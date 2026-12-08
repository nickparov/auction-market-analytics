export type BatchStatusUpdatePayload = {
  batchId: string
  status: string
  processedItems: number
  totalItems: number
  newItems: number
  updatedAt: string
}

export interface BatchStatusPublisherPort {
  publishToUser(userId: string, payload: BatchStatusUpdatePayload): void
}
