import amqp, { type Channel, type ChannelModel, type ConsumeMessage } from 'amqplib'
import {
  QUEUE_ANALYTICS_REPORT_GENERATE,
  QUEUE_BATCH_DELETE,
  QUEUE_BATCH_PROCESS,
  type AnalyticsReportProcessor,
  type AnalyticsReportRepo,
  type BatchClaimRepo,
  type BatchProcessor,
} from '@auction-market/items-core'
import type { ServiceMetrics } from '@auction-market/metrics'

export type QueueConsumerRuntime = {
  start: () => Promise<void>
  stop: () => Promise<void>
}

type ConsumerDeps = {
  rabbitUrl: string
  workerId: string
  leaseTtlMs: number
  batchClaimRepo: BatchClaimRepo
  batchProcessor: BatchProcessor
  analyticsReportRepo: AnalyticsReportRepo
  analyticsReportProcessor: AnalyticsReportProcessor
  metrics: ServiceMetrics
  serviceName: string
}

// Competing consumers for batch process/delete and analytics generation.
// Rabbit delivers the job id; Mongo claim-by-id is the real lock so duplicates are safe.
export async function createQueueConsumers(deps: ConsumerDeps): Promise<QueueConsumerRuntime> {
  const connection: ChannelModel = await amqp.connect(deps.rabbitUrl)
  const channel: Channel = await connection.createChannel()
  // One in-flight message per worker so a slow job does not starve peers of fair share.
  // In other words, if a worker is processing a message, no other worker can process the same message.
  await channel.prefetch(1)
  for (const queue of [QUEUE_BATCH_PROCESS, QUEUE_BATCH_DELETE, QUEUE_ANALYTICS_REPORT_GENERATE]) {
    // ensure queues exist and make them durable (durable - survives restarts)
    await channel.assertQueue(queue, { durable: true })
  }

  const staleBefore = () => new Date(Date.now() - deps.leaseTtlMs)

  function recordJob(queue: string, result: 'success' | 'failed' | 'skipped'): void {
    deps.metrics.jobsProcessedTotal.inc({
      queue,
      result,
      service: deps.serviceName,
    })
  }

  async function handleBatchProcess(message: ConsumeMessage): Promise<void> {
    // 1. Decode the job. The queue only carries a batchId — the batch row in Mongo is the source of truth.
    const payload = JSON.parse(message.content.toString()) as { batchId?: string }
    const batchId = payload.batchId
    if (!batchId) {
      // Malformed message: drop it so it cannot block the queue.
      channel.ack(message)
      recordJob(QUEUE_BATCH_PROCESS, 'skipped')
      return
    }

    // 2. Free leases that timed out (worker died mid-job). Those batches become claimable again.
    await deps.batchClaimRepo.reclaimStaleClaims(staleBefore())

    // 3. Atomically claim this batch for this worker. Only one consumer wins if the same id was delivered twice.
    const claimed = await deps.batchClaimRepo.claimUploadById(
      batchId,
      deps.workerId,
      staleBefore(),
    )
    if (!claimed) {
      // Already claimed, finished, or missing — ack so Rabbit does not redeliver forever.
      channel.ack(message)
      recordJob(QUEUE_BATCH_PROCESS, 'skipped')
      return
    }

    // 4. Do the real work under the lease (parse upload, write listings, mark batch done).
    await deps.batchProcessor.processBatch(claimed.id)

    // 5. Ack only after success so a crash before this line leaves the message for another worker.
    channel.ack(message)
    recordJob(QUEUE_BATCH_PROCESS, 'success')
  }

  async function handleBatchDelete(message: ConsumeMessage): Promise<void> {
    // 1. Decode the job. The queue only carries a batchId — the batch row in Mongo is the source of truth.
    const payload = JSON.parse(message.content.toString()) as { batchId?: string }
    const batchId = payload.batchId
    if (!batchId) {
      // Malformed message: drop it so it cannot block the queue.
      channel.ack(message)
      recordJob(QUEUE_BATCH_DELETE, 'skipped')
      return
    }

    // 2. Free leases that timed out (worker died mid-job). Those batches become claimable again.
    await deps.batchClaimRepo.reclaimStaleClaims(staleBefore())

    // 3. Atomically claim this batch for delete. Only one consumer wins if the same id was delivered twice.
    const claimed = await deps.batchClaimRepo.claimDeleteById(
      batchId,
      deps.workerId,
      staleBefore(),
    )
    if (!claimed) {
      // Already claimed, finished, or missing — ack so Rabbit does not redeliver forever.
      channel.ack(message)
      recordJob(QUEUE_BATCH_DELETE, 'skipped')
      return
    }

    // 4. Do the real work under the lease (remove listings tied to this batch, mark batch deleted).
    await deps.batchProcessor.deleteBatch(claimed.id)

    // 5. Ack only after success so a crash before this line leaves the message for another worker.
    channel.ack(message)
    recordJob(QUEUE_BATCH_DELETE, 'success')
  }

  // Analytics reports use their own claim table; ack drops if already claimed/done.
  async function handleAnalytics(message: ConsumeMessage): Promise<void> {
    const payload = JSON.parse(message.content.toString()) as { analyticsReportId?: string }
    const analyticsReportId = payload.analyticsReportId
    if (!analyticsReportId) {
      channel.ack(message)
      recordJob(QUEUE_ANALYTICS_REPORT_GENERATE, 'skipped')
      return
    }
    const claimed = await deps.analyticsReportRepo.claimById(
      analyticsReportId,
      deps.workerId,
      staleBefore(),
    )
    if (!claimed) {
      channel.ack(message)
      recordJob(QUEUE_ANALYTICS_REPORT_GENERATE, 'skipped')
      return
    }
    await deps.analyticsReportProcessor.processReport(claimed.id)
    channel.ack(message)
    recordJob(QUEUE_ANALYTICS_REPORT_GENERATE, 'success')
  }

  // Failures nack without requeue so a poison message does not loop forever.
  async function consume(
    queue: string,
    handler: (message: ConsumeMessage) => Promise<void>,
  ): Promise<void> {
    await channel.consume(queue, (message) => {
      if (!message) {
        return
      }
      void handler(message).catch((error) => {
        console.error(`[queue ${queue}] handler failed`, error)
        recordJob(queue, 'failed')
        channel.nack(message, false, false)
      })
    })
  }

  return {
    async start(): Promise<void> {
      await consume(QUEUE_BATCH_PROCESS, handleBatchProcess)
      await consume(QUEUE_BATCH_DELETE, handleBatchDelete)
      await consume(QUEUE_ANALYTICS_REPORT_GENERATE, handleAnalytics)
      console.log(
        `Items worker consuming queues as ${deps.workerId} (lease=${deps.leaseTtlMs}ms)`,
      )
    },
    async stop(): Promise<void> {
      await channel.close()
      await connection.close()
    },
  }
}
