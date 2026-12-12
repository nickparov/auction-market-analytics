import { BatchItem } from '../../domain/BatchItem.js'
import { getMongoSession } from '../database/mongoTransactionContext.js'
import { BatchItemModel } from './models/BatchItemModel.js'
import type { BatchItemRepo } from '../../application/ports/BatchItemRepo.js'

export class MongoBatchItemRepo implements BatchItemRepo {
  async upsertAssociation(item: BatchItem): Promise<void> {
    await BatchItemModel.updateOne(
      { batchId: item.batchId, itemId: item.itemId },
      {
        $inc: { occurrences: item.occurrences },
        $setOnInsert: { wasNew: item.wasNew },
      },
      { upsert: true, session: getMongoSession() },
    )
  }

  async bulkUpsertAssociations(items: BatchItem[]): Promise<void> {
    if (items.length === 0) {
      return
    }

    await BatchItemModel.bulkWrite(
      items.map((item) => ({
        updateOne: {
          filter: { batchId: item.batchId, itemId: item.itemId },
          update: {
            $inc: { occurrences: item.occurrences },
            $setOnInsert: { wasNew: item.wasNew },
          },
          upsert: true,
        },
      })),
      { ordered: false, session: getMongoSession() },
    )
  }

  async listByBatchId(batchId: string): Promise<BatchItem[]> {
    const documents = await BatchItemModel.find({ batchId })
      .session(getMongoSession() ?? null)
      .lean()
    return documents.map(
      (document) =>
        new BatchItem(document.batchId, document.itemId, document.occurrences, document.wasNew),
    )
  }

  async deleteByBatchId(batchId: string): Promise<number> {
    const result = await BatchItemModel.deleteMany(
      { batchId },
      { session: getMongoSession() },
    )
    return result.deletedCount
  }
}
