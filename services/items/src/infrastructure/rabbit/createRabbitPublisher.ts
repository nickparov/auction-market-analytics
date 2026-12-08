import amqp, { type Channel, type ChannelModel } from 'amqplib'
import {
  QUEUE_ANALYTICS_REPORT_GENERATE,
  QUEUE_BATCH_DELETE,
  QUEUE_BATCH_PROCESS,
} from '@auction-market/items-core'
import type { JobQueuePublisher } from '../../application/ports/JobQueuePublisher.js'

const QUEUES = [QUEUE_BATCH_PROCESS, QUEUE_BATCH_DELETE, QUEUE_ANALYTICS_REPORT_GENERATE] as const

// Durable publisher used by the items API to enqueue batch and analytics work.
export async function createRabbitPublisher(rabbitUrl: string): Promise<JobQueuePublisher> {
  const connection: ChannelModel = await amqp.connect(rabbitUrl)
  const channel: Channel = await connection.createChannel()
  for (const queue of QUEUES) {
    await channel.assertQueue(queue, { durable: true })
  }

  return {
    async publish(queue: string, payload: object): Promise<void> {
      const body = Buffer.from(JSON.stringify(payload))
      const ok = channel.sendToQueue(queue, body, {
        persistent: true,
        contentType: 'application/json',
      })
      if (!ok) {
        await new Promise<void>((resolve) => channel.once('drain', () => resolve()))
      }
    },
    async close(): Promise<void> {
      await channel.close()
      await connection.close()
    },
  }
}
