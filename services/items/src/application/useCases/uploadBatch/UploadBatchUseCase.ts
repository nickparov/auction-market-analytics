import { randomUUID } from 'node:crypto'
import { BatchHistory, QUEUE_BATCH_PROCESS } from '@auction-market/items-core'
import type { BatchHistoryRepo } from '@auction-market/items-core'
import type { JobQueuePublisher } from '../../ports/JobQueuePublisher.js'
import type { UploadBatchInput } from './types/UploadBatchInput.js'
import type { UploadBatchOutput } from './types/UploadBatchOutput.js'

// Stage file, create or reuse pending batch by idempotency key, then enqueue process work.
export class UploadBatchUseCase {
  constructor(
    private readonly batchHistoryRepo: BatchHistoryRepo,
    private readonly jobQueue: JobQueuePublisher,
  ) {}

  async execute(input: UploadBatchInput): Promise<UploadBatchOutput> {
    const existing = await this.batchHistoryRepo.findByIdempotencyKey(
      input.userId,
      input.idempotencyKey,
    )
    if (existing) {
      if (existing.status === 'pending') {
        await this.jobQueue.publish(QUEUE_BATCH_PROCESS, { batchId: existing.id })
      }
      return { batchId: existing.id, status: existing.status }
    }

    const batch = new BatchHistory(
      randomUUID(),
      input.userId,
      'pending',
      0,
      0,
      0,
      new Date(),
      undefined,
      undefined,
      input.idempotencyKey,
    )
    try {
      await this.batchHistoryRepo.create({
        batch,
        stagedFilePath: input.stagedFilePath,
        idempotencyKey: input.idempotencyKey,
      })
    } catch (error) {
      // Concurrent upload with the same iKey: return the winner's batch.
      const raced = await this.batchHistoryRepo.findByIdempotencyKey(
        input.userId,
        input.idempotencyKey,
      )
      if (raced) {
        if (raced.status === 'pending') {
          await this.jobQueue.publish(QUEUE_BATCH_PROCESS, { batchId: raced.id })
        }
        return { batchId: raced.id, status: raced.status }
      }
      throw error
    }
    await this.jobQueue.publish(QUEUE_BATCH_PROCESS, { batchId: batch.id })
    return { batchId: batch.id, status: 'pending' }
  }
}
