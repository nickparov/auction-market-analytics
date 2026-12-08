import type { BatchItem } from '../../domain/BatchItem.js'

export interface BatchItemRepo {
  upsertAssociation(item: BatchItem): Promise<void>
  bulkUpsertAssociations(items: BatchItem[]): Promise<void>
  listByBatchId(batchId: string): Promise<BatchItem[]>
  deleteByBatchId(batchId: string): Promise<number>
}
