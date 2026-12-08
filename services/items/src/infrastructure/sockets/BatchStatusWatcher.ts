import type { ChangeStream } from 'mongodb'
import {
  ensureBatchHistoryPreImages,
  watchBatchHistory,
} from '@auction-market/items-core'
import type { BatchStatusPublisherPort } from '../../application/ports/BatchStatusPublisherPort.js'

// Relays Mongo batch-history change stream events to authenticated socket rooms.
export class BatchStatusWatcher {
  private changeStream: ChangeStream | null = null

  constructor(private readonly publisher: BatchStatusPublisherPort) {}

  start(): void {
    void this.ensurePreImages().finally(() => {
      this.openStream()
    })
  }

  async stop(): Promise<void> {
    if (this.changeStream) {
      await this.changeStream.close()
    }
    this.changeStream = null
  }

  private openStream(): void {
    const changeStream = watchBatchHistory([], {
      fullDocument: 'updateLookup',
      fullDocumentBeforeChange: 'whenAvailable',
    })
    this.changeStream = changeStream

    changeStream.on('change', (change) => {
      if (change.operationType === 'delete') {
        const before = change.fullDocumentBeforeChange as
          | {
              _id: string
              userId: string
              processedItems?: number
              totalItems?: number
              newItems?: number
            }
          | undefined
        if (!before) {
          return
        }
        this.publisher.publishToUser(before.userId, {
          batchId: before._id,
          status: 'deleted',
          processedItems: before.processedItems ?? 0,
          totalItems: before.totalItems ?? 0,
          newItems: before.newItems ?? 0,
          updatedAt: new Date().toISOString(),
        })
        return
      }

      if (
        change.operationType !== 'insert' &&
        change.operationType !== 'update' &&
        change.operationType !== 'replace'
      ) {
        return
      }

      const document = change.fullDocument
      if (!document) {
        return
      }

      this.publisher.publishToUser(document.userId, {
        batchId: document._id,
        status: document.status,
        processedItems: document.processedItems,
        totalItems: document.totalItems,
        newItems: document.newItems,
        updatedAt: new Date().toISOString(),
      })
    })

    changeStream.on('error', (error) => {
      console.error('batch history change stream error', error)
      this.restart()
    })
  }

  // Needed so delete events can include userId via fullDocumentBeforeChange.
  private async ensurePreImages(): Promise<void> {
    try {
      await ensureBatchHistoryPreImages()
    } catch (error) {
      console.warn('Could not enable batchHistory pre-images for delete events', error)
    }
  }

  private restart(): void {
    void this.stop().then(() => {
      setTimeout(() => this.start(), 2000)
    })
  }
}
