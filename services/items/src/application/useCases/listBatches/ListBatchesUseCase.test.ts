import { describe, expect, it } from 'vitest'
import { BatchHistory } from '@auction-market/items-core'
import type { BatchHistoryRepo } from '@auction-market/items-core'
import { ListBatchesUseCase } from './ListBatchesUseCase.js'

describe('ListBatchesUseCase', () => {
  it('computes totalPages and hasMore', async () => {
    const repository: BatchHistoryRepo = {
      create: async () => {
        throw new Error('unused')
      },
      findById: async () => null,
      findStagedFilePath: async () => null,
      listByUser: async () => ({
        batches: [new BatchHistory('1', 'u1', 'completed', 1, 1, 1, new Date())],
        total: 47,
      }),
      updateProgress: async () => {
        throw new Error('unused')
      },
      delete: async () => undefined,
    }

    const result = await new ListBatchesUseCase(repository).execute({
      userId: 'u1',
      offset: 0,
      limit: 10,
    })
    expect(result.pagination.totalPages).toBe(5)
    expect(result.pagination.hasMore).toBe(true)
  })
})
