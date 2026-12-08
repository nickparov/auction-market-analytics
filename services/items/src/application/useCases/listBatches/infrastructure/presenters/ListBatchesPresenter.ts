import type { Response } from 'express'
import type { ListBatchesOutput } from '../../types/ListBatchesOutput.js'

export class ListBatchesPresenter {
  present(response: Response, output: ListBatchesOutput): void {
    response.json({
      batches: output.batches.map((batch) => ({
        id: batch.id,
        status: batch.status,
        totalItems: batch.totalItems,
        processedItems: batch.processedItems,
        newItems: batch.newItems,
        createdAt: batch.createdAt.toISOString(),
        completedAt: batch.completedAt?.toISOString(),
        error: batch.error,
      })),
      pagination: output.pagination,
    })
  }
}
