import type { AuctionItem } from '../../domain/AuctionItem.js'
import type {
  AuctionItemRepo,
  AuctionUpsertEntry,
  AuctionUpsertResult,
  ObservationQuery,
  ReferenceCountDelta,
} from '../../application/ports/AuctionItemRepo.js'
import type { ObservationListCache } from '../../application/ports/ObservationListCache.js'
import { isInMongoTransaction } from '../database/mongoTransactionContext.js'

// Decorates AuctionItemRepo: caches listByCatalogItem and bumps catalog versions on writes.
export class CachingAuctionItemRepo implements AuctionItemRepo {
  constructor(
    private readonly inner: AuctionItemRepo,
    private readonly cache: ObservationListCache,
  ) {}

  findByFingerprint(fingerprint: string): Promise<AuctionItem | null> {
    return this.inner.findByFingerprint(fingerprint)
  }

  async create(item: AuctionItem): Promise<AuctionItem> {
    const created = await this.inner.create(item)
    await this.cache.invalidateCatalogIds([created.catalogItemId])
    return created
  }

  async upsertByFingerprints(entries: AuctionUpsertEntry[]): Promise<AuctionUpsertResult[]> {
    const results = await this.inner.upsertByFingerprints(entries)
    // Skip while a UnitOfWork txn is open; BatchProcessor invalidates after commit.
    if (!isInMongoTransaction()) {
      const catalogIds = [...new Set(entries.map((entry) => entry.catalogItemId))]
      await this.cache.invalidateCatalogIds(catalogIds)
    }
    return results
  }

  async incrementReferenceCount(id: string, by?: number): Promise<AuctionItem> {
    const item = await this.inner.incrementReferenceCount(id, by)
    await this.cache.invalidateCatalogIds([item.catalogItemId])
    return item
  }

  async decrementReferenceCount(id: string, by?: number): Promise<AuctionItem | null> {
    const item = await this.inner.decrementReferenceCount(id, by)
    if (item) {
      await this.cache.invalidateCatalogIds([item.catalogItemId])
    }
    return item
  }

  async bulkDecrementReferenceCounts(entries: ReferenceCountDelta[]): Promise<string[]> {
    const catalogIds = await this.inner.bulkDecrementReferenceCounts(entries)
    if (!isInMongoTransaction()) {
      await this.cache.invalidateCatalogIds(catalogIds)
    }
    return catalogIds
  }

  deleteIfUnreferenced(id: string): Promise<boolean> {
    return this.inner.deleteIfUnreferenced(id)
  }

  deleteUnreferenced(ids: string[]): Promise<number> {
    return this.inner.deleteUnreferenced(ids)
  }

  async listByCatalogItem(query: ObservationQuery): Promise<AuctionItem[]> {
    const cached = await this.cache.getList(query)
    if (cached) {
      return cached
    }
    const items = await this.inner.listByCatalogItem(query)
    await this.cache.setList(query, items)
    return items
  }

  listFingerprintsByCatalogItem(
    query: Omit<ObservationQuery, 'offset' | 'limit'>,
  ): Promise<string[]> {
    return this.inner.listFingerprintsByCatalogItem(query)
  }

  countByCatalogItem(catalogItemId: string): Promise<number> {
    return this.inner.countByCatalogItem(catalogItemId)
  }
}
