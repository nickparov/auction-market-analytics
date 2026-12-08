import { ForbiddenError, NotFoundError } from '../../../shared/errors/ItemsErrors.js'
import type { BatchHistoryRepo } from '@auction-market/items-core'
import type { GetBatchInput } from './types/GetBatchInput.js'
import type { GetBatchOutput } from './types/GetBatchOutput.js'

export class GetBatchUseCase {
  constructor(private readonly batchHistoryRepo: BatchHistoryRepo) {}

  async execute(input: GetBatchInput): Promise<GetBatchOutput> {
    const batch = await this.batchHistoryRepo.findById(input.batchId)
    if (!batch) {
      throw new NotFoundError('Batch not found')
    }
    if (batch.userId !== input.userId) {
      throw new ForbiddenError('Batch does not belong to the authenticated user')
    }
    return batch
  }
}
