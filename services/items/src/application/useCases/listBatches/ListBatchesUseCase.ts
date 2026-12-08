import { ValidationError } from '../../../shared/errors/ItemsErrors.js'
import type { BatchHistoryRepo } from '@auction-market/items-core'
import type { ListBatchesInput } from './types/ListBatchesInput.js'
import type { ListBatchesOutput } from './types/ListBatchesOutput.js'

const DEFAULT_LIMIT = 10
const MAX_LIMIT = 50

export class ListBatchesUseCase {
  constructor(private readonly batchHistoryRepo: BatchHistoryRepo) {}

  async execute(input: ListBatchesInput): Promise<ListBatchesOutput> {
    const offset = Number.isFinite(input.offset) ? input.offset : 0
    const limit = Number.isFinite(input.limit) ? input.limit : DEFAULT_LIMIT

    if (offset < 0) {
      throw new ValidationError('offset must be nonnegative')
    }
    if (limit < 1 || limit > MAX_LIMIT) {
      throw new ValidationError(`limit must be between 1 and ${MAX_LIMIT}`)
    }

    const { batches, total } = await this.batchHistoryRepo.listByUser({
      userId: input.userId,
      offset,
      limit,
    })

    const totalPages = total === 0 ? 0 : Math.ceil(total / limit)

    return {
      batches,
      pagination: {
        offset,
        limit,
        total,
        totalPages,
        hasMore: offset + batches.length < total,
      },
    }
  }
}
