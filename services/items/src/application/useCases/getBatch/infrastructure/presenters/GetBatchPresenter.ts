import type { Response } from 'express'
import type { GetBatchOutput } from '../../types/GetBatchOutput.js'

export class GetBatchPresenter {
  present(response: Response, output: GetBatchOutput): void {
    response.json({
      id: output.id,
      status: output.status,
      totalItems: output.totalItems,
      processedItems: output.processedItems,
      newItems: output.newItems,
      createdAt: output.createdAt.toISOString(),
      completedAt: output.completedAt?.toISOString(),
      error: output.error,
    })
  }
}
