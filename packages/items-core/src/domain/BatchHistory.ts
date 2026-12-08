export type BatchStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'deleting'

export class BatchHistory {
  constructor(
    readonly id: string,
    readonly userId: string,
    readonly status: BatchStatus,
    readonly totalItems: number,
    readonly processedItems: number,
    readonly newItems: number,
    readonly createdAt: Date,
    readonly completedAt?: Date,
    readonly error?: string,
    readonly idempotencyKey?: string,
  ) {}
}
