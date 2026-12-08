export type BatchStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'deleting'

export type BatchRecord = {
  id: string
  status: BatchStatus
  totalItems: number
  processedItems: number
  newItems: number
  createdAt: string
  completedAt?: string
  error?: string
}

export type BatchListResponse = {
  batches: BatchRecord[]
  pagination: {
    offset: number
    limit: number
    total: number
    totalPages: number
    hasMore: boolean
  }
}
