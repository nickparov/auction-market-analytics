import type { CatalogItem } from '../../domain/CatalogItem.js'
import type {
  CatalogIdentity,
  CatalogItemRepo,
} from '../../application/ports/CatalogItemRepo.js'
import type { CatalogItemCache } from '../../application/ports/CatalogItemCache.js'
import { isInMongoTransaction } from '../database/mongoTransactionContext.js'

// Decorates CatalogItemRepo: caches id/identity/search reads; invalidates on catalog writes.
export class CachingCatalogItemRepo implements CatalogItemRepo {
  constructor(
    private readonly inner: CatalogItemRepo,
    private readonly cache: CatalogItemCache,
  ) {}

  async findByIdentity(normalizedName: string): Promise<CatalogItem | null> {
    const cached = await this.cache.getByNormalizedName(normalizedName)
    if (cached !== undefined) {
      return cached
    }
    const item = await this.inner.findByIdentity(normalizedName)
    if (item) {
      await this.cache.setByNormalizedName(item)
      await this.cache.setById(item)
    }
    return item
  }

  async create(item: CatalogItem): Promise<CatalogItem> {
    const created = await this.inner.create(item)
    await this.cache.invalidateItems([{ id: created.id, normalizedName: created.normalizedName }])
    return created
  }

  async resolveIdentities(identities: CatalogIdentity[]): Promise<Map<string, string>> {
    const resolved = await this.inner.resolveIdentities(identities)
    // Skip while a UnitOfWork txn is open; BatchProcessor invalidates after commit.
    if (!isInMongoTransaction()) {
      await this.cache.invalidateAllSearches()
    }
    return resolved
  }

  async searchByNormalizedSubstring(substring: string, limit: number): Promise<CatalogItem[]> {
    const cached = await this.cache.getSearch(substring, limit)
    if (cached) {
      return cached
    }
    const items = await this.inner.searchByNormalizedSubstring(substring, limit)
    await this.cache.setSearch(substring, limit, items)
    return items
  }

  findRandom(): Promise<CatalogItem | null> {
    return this.inner.findRandom()
  }

  async findById(id: string): Promise<CatalogItem | null> {
    const cached = await this.cache.getById(id)
    if (cached !== undefined) {
      return cached
    }
    const item = await this.inner.findById(id)
    if (item) {
      await this.cache.setById(item)
      await this.cache.setByNormalizedName(item)
    }
    return item
  }

  async deleteIfUnused(id: string): Promise<void> {
    const existing = await this.inner.findById(id)
    await this.inner.deleteIfUnused(id)
    await this.cache.invalidateItems([
      { id, normalizedName: existing?.normalizedName },
    ])
  }

  async deleteUnused(ids: string[]): Promise<number> {
    const deleted = await this.inner.deleteUnused(ids)
    await this.cache.invalidateItems(ids.map((id) => ({ id })))
    await this.cache.invalidateAllSearches()
    return deleted
  }
}
