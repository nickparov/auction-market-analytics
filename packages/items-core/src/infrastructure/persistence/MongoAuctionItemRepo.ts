import { randomUUID } from 'node:crypto'
import { AuctionItem, type AuctionItemFields } from '../../domain/AuctionItem.js'
import { getMongoSession } from '../database/mongoTransactionContext.js'
import { AuctionItemModel } from './models/AuctionItemModel.js'
import type {
  AuctionItemRepo,
  AuctionUpsertEntry,
  AuctionUpsertResult,
  ObservationQuery,
} from '../../application/ports/AuctionItemRepo.js'

export class MongoAuctionItemRepo implements AuctionItemRepo {
  async findByFingerprint(fingerprint: string): Promise<AuctionItem | null> {
    const document = await AuctionItemModel.findOne({ fingerprint }).lean()
    return document ? this.toEntity(document) : null
  }

  async create(item: AuctionItem): Promise<AuctionItem> {
    await AuctionItemModel.create({
      _id: item.id,
      catalogItemId: item.catalogItemId,
      fingerprint: item.fingerprint,
      createdAt: item.createdAt,
      referenceCount: item.referenceCount,
      ...item.fields,
    })
    return item
  }

  // One bulkWrite for the chunk, then one find to resolve ids / wasNew for batch joins.
  async upsertByFingerprints(entries: AuctionUpsertEntry[]): Promise<AuctionUpsertResult[]> {
    if (entries.length === 0) {
      return []
    }

    const now = new Date()
    const fingerprints = entries.map((entry) => entry.fingerprint)
    const ops = entries.map((entry) => ({
      updateOne: {
        filter: { fingerprint: entry.fingerprint },
        update: {
          $setOnInsert: {
            _id: randomUUID(),
            catalogItemId: entry.catalogItemId,
            fingerprint: entry.fingerprint,
            createdAt: now,
            ...entry.fields,
          },
          $inc: { referenceCount: entry.occurrences },
        },
        upsert: true,
      },
    }))

    const session = getMongoSession()
    const writeResult = await AuctionItemModel.bulkWrite(ops, { ordered: false, session })
    const upsertedIndexes = new Set(
      Object.keys(writeResult.upsertedIds ?? {}).map((index) => Number(index)),
    )

    const documents = await AuctionItemModel.find({ fingerprint: { $in: fingerprints } })
      .select({ _id: 1, fingerprint: 1 })
      .session(session ?? null)
      .lean()
    const idByFingerprint = new Map(
      documents.map((document) => [String(document.fingerprint), String(document._id)]),
    )

    return entries.map((entry, index) => {
      const id = idByFingerprint.get(entry.fingerprint)
      if (!id) {
        throw new Error(`AuctionItem missing after upsert for fingerprint ${entry.fingerprint}`)
      }
      return {
        fingerprint: entry.fingerprint,
        id,
        wasNew: upsertedIndexes.has(index),
      }
    })
  }

  async incrementReferenceCount(id: string, by = 1): Promise<AuctionItem> {
    const document = await AuctionItemModel.findByIdAndUpdate(
      id,
      { $inc: { referenceCount: by } },
      { returnDocument: 'after' },
    ).lean()
    if (!document) {
      throw new Error(`AuctionItem ${id} not found`)
    }
    return this.toEntity(document)
  }

  async decrementReferenceCount(id: string, by = 1): Promise<AuctionItem | null> {
    const document = await AuctionItemModel.findByIdAndUpdate(
      id,
      { $inc: { referenceCount: -by } },
      { returnDocument: 'after' },
    ).lean()
    return document ? this.toEntity(document) : null
  }

  async bulkDecrementReferenceCounts(entries: { id: string; by: number }[]): Promise<string[]> {
    if (entries.length === 0) {
      return []
    }

    const session = getMongoSession()
    const ids = entries.map((entry) => entry.id)
    const documents = await AuctionItemModel.find({ _id: { $in: ids } })
      .select({ _id: 1, catalogItemId: 1 })
      .session(session ?? null)
      .lean()
    const catalogIds = [
      ...new Set(documents.map((document) => String(document.catalogItemId))),
    ]

    await AuctionItemModel.bulkWrite(
      entries.map((entry) => ({
        updateOne: {
          filter: { _id: entry.id },
          update: { $inc: { referenceCount: -entry.by } },
        },
      })),
      { ordered: false, session },
    )

    return catalogIds
  }

  async deleteIfUnreferenced(id: string): Promise<boolean> {
    const result = await AuctionItemModel.deleteOne(
      { _id: id, referenceCount: { $lte: 0 } },
      { session: getMongoSession() },
    )
    return result.deletedCount > 0
  }

  async deleteUnreferenced(ids: string[]): Promise<number> {
    if (ids.length === 0) {
      return 0
    }
    const result = await AuctionItemModel.deleteMany(
      {
        _id: { $in: ids },
        referenceCount: { $lte: 0 },
      },
      { session: getMongoSession() },
    )
    return result.deletedCount
  }

  async listByCatalogItem(query: ObservationQuery): Promise<AuctionItem[]> {
    const filter = this.catalogPeriodFilter(query)

    const documents = await AuctionItemModel.find(filter)
      .sort({ Time: -1, _id: -1 })
      .skip(query.offset)
      .limit(query.limit)
      .lean()

    return documents.map((document) => this.toEntity(document))
  }

  async listFingerprintsByCatalogItem(
    query: Omit<ObservationQuery, 'offset' | 'limit'>,
  ): Promise<string[]> {
    const filter = this.catalogPeriodFilter(query)
    const documents = await AuctionItemModel.find(filter).select('fingerprint').lean()
    return documents.map((document) => String(document.fingerprint))
  }

  async countByCatalogItem(catalogItemId: string): Promise<number> {
    return AuctionItemModel.countDocuments({ catalogItemId })
  }

  // Period bounds are dump Time (Unix seconds), not ingest createdAt.
  private catalogPeriodFilter(query: {
    catalogItemId: string
    from?: Date
    to?: Date
  }): Record<string, unknown> {
    const filter: Record<string, unknown> = { catalogItemId: query.catalogItemId }
    if (query.from || query.to) {
      const time: Record<string, number> = {}
      if (query.from) {
        time.$gte = Math.floor(query.from.getTime() / 1000)
      }
      if (query.to) {
        time.$lte = Math.floor(query.to.getTime() / 1000)
      }
      filter.Time = time
    }
    return filter
  }

  private toEntity(document: Record<string, unknown> & { _id: string }): AuctionItem {
    const fields: AuctionItemFields = {
      Name: String(document.Name),
      Price: Number(document.Price),
      TimeLeft: Number(document.TimeLeft),
      Time: Number(document.Time),
      Count: Number(document.Count),
      MinimumBid: Number(document.MinimumBid),
      MinimumIncrement: Number(document.MinimumIncrement),
      Buyout: Number(document.Buyout),
      CurrentBid: Number(document.CurrentBid),
    }

    return new AuctionItem(
      document._id,
      String(document.catalogItemId),
      String(document.fingerprint),
      new Date(document.createdAt as Date),
      Number(document.referenceCount),
      fields,
    )
  }
}
