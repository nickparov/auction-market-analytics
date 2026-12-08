import { CatalogItem } from '../../domain/CatalogItem.js'
import type { CatalogItemCache } from '../../application/ports/CatalogItemCache.js'
import type { RedisClient } from './connectRedis.js'

const TTL_SECONDS = 5 * 60
const SEARCH_VERSION_KEY = 'catalog:search:ver'
const ABSENT = '__absent__'

type CachedCatalogItem = {
  id: string
  name: string
  normalizedName: string
  createdAt: string
}

// Redis catalog cache: id/identity entries + versioned search keys.
export class RedisCatalogItemCache implements CatalogItemCache {
  constructor(private readonly client: RedisClient) {}

  async getById(id: string): Promise<CatalogItem | null | undefined> {
    return this.readItem(idKey(id))
  }

  async setById(item: CatalogItem): Promise<void> {
    await this.writeItem(idKey(item.id), item)
  }

  async getByNormalizedName(normalizedName: string): Promise<CatalogItem | null | undefined> {
    return this.readItem(normKey(normalizedName))
  }

  async setByNormalizedName(item: CatalogItem): Promise<void> {
    await this.writeItem(normKey(item.normalizedName), item)
  }

  async getSearch(substring: string, limit: number): Promise<CatalogItem[] | null> {
    try {
      const version = await this.readSearchVersion()
      const raw = await this.client.get(searchKey(version, substring, limit))
      if (!raw) {
        return null
      }
      const parsed = JSON.parse(raw) as CachedCatalogItem[]
      return parsed.map(toEntity)
    } catch (error) {
      console.error('[redis] catalog getSearch failed; treating as miss', error)
      return null
    }
  }

  async setSearch(substring: string, limit: number, items: CatalogItem[]): Promise<void> {
    try {
      const version = await this.readSearchVersion()
      const payload = JSON.stringify(items.map(toCached))
      await this.client.set(searchKey(version, substring, limit), payload, { EX: TTL_SECONDS })
    } catch (error) {
      console.error('[redis] catalog setSearch failed; skipping', error)
    }
  }

  async invalidateItems(items: Array<{ id: string; normalizedName?: string }>): Promise<void> {
    if (items.length === 0) {
      return
    }
    try {
      const keys = new Set<string>()
      for (const item of items) {
        if (item.id) {
          keys.add(idKey(item.id))
        }
        if (item.normalizedName) {
          keys.add(normKey(item.normalizedName))
        }
      }
      const multi = this.client.multi()
      if (keys.size > 0) {
        multi.del([...keys])
      }
      multi.incr(SEARCH_VERSION_KEY)
      await multi.exec()
    } catch (error) {
      console.error('[redis] catalog invalidateItems failed; skipping', error)
    }
  }

  async invalidateAllSearches(): Promise<void> {
    try {
      await this.client.incr(SEARCH_VERSION_KEY)
    } catch (error) {
      console.error('[redis] catalog invalidateAllSearches failed; skipping', error)
    }
  }

  private async readItem(key: string): Promise<CatalogItem | null | undefined> {
    try {
      const raw = await this.client.get(key)
      if (!raw) {
        return undefined
      }
      if (raw === ABSENT) {
        return null
      }
      return toEntity(JSON.parse(raw) as CachedCatalogItem)
    } catch (error) {
      console.error('[redis] catalog readItem failed; treating as miss', error)
      return undefined
    }
  }

  private async writeItem(key: string, item: CatalogItem): Promise<void> {
    try {
      await this.client.set(key, JSON.stringify(toCached(item)), { EX: TTL_SECONDS })
    } catch (error) {
      console.error('[redis] catalog writeItem failed; skipping', error)
    }
  }

  private async readSearchVersion(): Promise<string> {
    const value = await this.client.get(SEARCH_VERSION_KEY)
    return value ?? '0'
  }
}

function idKey(id: string): string {
  return `catalog:id:${id}`
}

function normKey(normalizedName: string): string {
  return `catalog:norm:${normalizedName}`
}

function searchKey(version: string, substring: string, limit: number): string {
  return `catalog:search:${version}:${substring}:${limit}`
}

function toCached(item: CatalogItem): CachedCatalogItem {
  return {
    id: item.id,
    name: item.name,
    normalizedName: item.normalizedName,
    createdAt: item.createdAt.toISOString(),
  }
}

function toEntity(cached: CachedCatalogItem): CatalogItem {
  return new CatalogItem(
    cached.id,
    cached.name,
    cached.normalizedName,
    new Date(cached.createdAt),
  )
}
