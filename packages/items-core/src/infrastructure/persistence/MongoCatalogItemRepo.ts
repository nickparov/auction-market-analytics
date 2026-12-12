import { randomUUID } from 'node:crypto'
import { CatalogItem } from '../../domain/CatalogItem.js'
import { getMongoSession } from '../database/mongoTransactionContext.js'
import { AuctionItemModel } from './models/AuctionItemModel.js'
import { CatalogItemModel } from './models/CatalogItemModel.js'
import {
  catalogIdentityKey,
  type CatalogIdentity,
  type CatalogItemRepo,
} from '../../application/ports/CatalogItemRepo.js'

export class MongoCatalogItemRepo implements CatalogItemRepo {
  async findByIdentity(normalizedName: string): Promise<CatalogItem | null> {
    const document = await CatalogItemModel.findOne({ normalizedName }).lean()
    return document ? this.toEntity(document) : null
  }

  async create(item: CatalogItem): Promise<CatalogItem> {
    await CatalogItemModel.create({
      _id: item.id,
      name: item.name,
      normalizedName: item.normalizedName,
      createdAt: item.createdAt,
    })
    return item
  }

  // Find existing catalog rows, insert any missing identities, return id map for the chunk.
  async resolveIdentities(identities: CatalogIdentity[]): Promise<Map<string, string>> {
    const resolved = new Map<string, string>()
    if (identities.length === 0) {
      return resolved
    }

    const unique = new Map<string, CatalogIdentity>()
    for (const identity of identities) {
      unique.set(catalogIdentityKey(identity.normalizedName), identity)
    }

    const uniqueList = [...unique.values()]
    await this.loadExistingInto(uniqueList, resolved)

    const missing = uniqueList.filter(
      (identity) => !resolved.has(catalogIdentityKey(identity.normalizedName)),
    )
    if (missing.length === 0) {
      return resolved
    }

    const now = new Date()
    const documents = missing.map((identity) => ({
      _id: randomUUID(),
      name: identity.name,
      normalizedName: identity.normalizedName,
      createdAt: now,
    }))

    const session = getMongoSession()
    try {
      await CatalogItemModel.insertMany(documents, { ordered: false, session })
      for (const document of documents) {
        resolved.set(catalogIdentityKey(document.normalizedName), document._id)
      }
    } catch {
      // Duplicate-key races: reload whatever won the insert.
      await this.loadExistingInto(missing, resolved)
    }

    return resolved
  }

  private async loadExistingInto(
    identities: CatalogIdentity[],
    resolved: Map<string, string>,
  ): Promise<void> {
    if (identities.length === 0) {
      return
    }

    const documents = await CatalogItemModel.find({
      normalizedName: { $in: identities.map((identity) => identity.normalizedName) },
    })
      .select({ _id: 1, normalizedName: 1 })
      .session(getMongoSession() ?? null)
      .lean()

    for (const document of documents) {
      resolved.set(catalogIdentityKey(document.normalizedName), document._id)
    }
  }

  async searchByNormalizedSubstring(substring: string, limit: number): Promise<CatalogItem[]> {
    const escaped = substring.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const documents = await CatalogItemModel.find({
      normalizedName: { $regex: escaped },
    })
      .sort({ normalizedName: 1 })
      .limit(limit)
      .lean()

    return documents.map((document) => this.toEntity(document))
  }

  async findRandom(): Promise<CatalogItem | null> {
    const documents = await CatalogItemModel.aggregate([{ $sample: { size: 1 } }])
    const document = documents[0] as
      | { _id: string; name: string; normalizedName: string; createdAt: Date }
      | undefined
    return document ? this.toEntity(document) : null
  }

  async findById(id: string): Promise<CatalogItem | null> {
    const document = await CatalogItemModel.findById(id).lean()
    return document ? this.toEntity(document) : null
  }

  async deleteIfUnused(id: string): Promise<void> {
    const session = getMongoSession()
    const remaining = await AuctionItemModel.countDocuments(
      { catalogItemId: id },
      { session },
    )
    if (remaining === 0) {
      await CatalogItemModel.deleteOne({ _id: id }, { session })
    }
  }

  async deleteUnused(ids: string[]): Promise<number> {
    if (ids.length === 0) {
      return 0
    }

    const session = getMongoSession()
    const uniqueIds = [...new Set(ids)]
    const stillUsed = await AuctionItemModel.distinct('catalogItemId', {
      catalogItemId: { $in: uniqueIds },
    }).session(session ?? null)
    const usedSet = new Set(stillUsed.map(String))
    const unusedIds = uniqueIds.filter((id) => !usedSet.has(id))
    if (unusedIds.length === 0) {
      return 0
    }

    const result = await CatalogItemModel.deleteMany(
      { _id: { $in: unusedIds } },
      { session },
    )
    return result.deletedCount
  }

  private toEntity(document: {
    _id: string
    name: string
    normalizedName: string
    createdAt: Date
  }): CatalogItem {
    return new CatalogItem(
      document._id,
      document.name,
      document.normalizedName,
      document.createdAt,
    )
  }
}
