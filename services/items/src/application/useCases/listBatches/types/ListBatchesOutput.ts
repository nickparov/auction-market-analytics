import type { BatchHistory } from '@auction-market/items-core'

export type ListBatchesOutput = {
  batches: BatchHistory[]
  pagination: {
    offset: number
    limit: number
    total: number
    totalPages: number
    hasMore: boolean
  }
}
