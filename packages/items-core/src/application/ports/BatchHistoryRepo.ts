import type { BatchHistory, BatchStatus } from '../../domain/BatchHistory.js'

export type BatchListQuery = {
  userId: string
  offset: number
  limit: number
}

export type BatchListResult = {
  batches: BatchHistory[]
  total: number
}

export type BatchProgressUpdate = {
  status?: BatchStatus
  totalItems?: number
  processedItems?: number
  newItems?: number
  completedAt?: Date
  error?: string
}

export type CreateBatchInput = {
  batch: BatchHistory
  stagedFilePath: string
  idempotencyKey: string
}

export interface BatchHistoryRepo {
  create(input: CreateBatchInput): Promise<BatchHistory>
  findById(id: string): Promise<BatchHistory | null>
  findByIdempotencyKey(userId: string, idempotencyKey: string): Promise<BatchHistory | null>
  findStagedFilePath(id: string): Promise<string | null>
  listByUser(query: BatchListQuery): Promise<BatchListResult>
  updateProgress(id: string, update: BatchProgressUpdate): Promise<BatchHistory>
  delete(id: string): Promise<void>
}
