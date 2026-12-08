import { AuctionItem, type AuctionItemFields } from '../../domain/AuctionItem.js'
import type { ObservationQuery } from '../../application/ports/AuctionItemRepo.js'
import type { ObservationListCache } from '../../application/ports/ObservationListCache.js'
import type { RedisClient } from './connectRedis.js'

const LIST_TTL_SECONDS = 5 * 60

type CachedAuctionItem = {
  id: string
  catalogItemId: string
  fingerprint: string
  createdAt: string
  referenceCount: number
  fields: AuctionItemFields
}

// Redis-backed list cache using per-catalog version keys so invalidation needs no SCAN.
export class RedisObservationListCache implements ObservationListCache {
  constructor(private readonly client: RedisClient) {}

  async getList(query: ObservationQuery): Promise<AuctionItem[] | null> {
    try {
      const version = await this.readVersion(query.catalogItemId)
      const raw = await this.client.get(listKey(version, query))
      if (!raw) {
        return null
      }
      const parsed = JSON.parse(raw) as CachedAuctionItem[]
      return parsed.map(toEntity)
    } catch (error) {
      console.error('[redis] getList failed; treating as miss', error)
      return null
    }
  }

  async setList(query: ObservationQuery, items: AuctionItem[]): Promise<void> {
    try {
      const version = await this.readVersion(query.catalogItemId)
      const payload = JSON.stringify(items.map(toCached))
      await this.client.set(listKey(version, query), payload, { EX: LIST_TTL_SECONDS })
    } catch (error) {
      console.error('[redis] setList failed; skipping cache write', error)
    }
  }

  async invalidateCatalogIds(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids.filter(Boolean))]
    if (uniqueIds.length === 0) {
      return
    }
    try {
      const multi = this.client.multi()
      for (const id of uniqueIds) {
        multi.incr(versionKey(id))
      }
      await multi.exec()
    } catch (error) {
      console.error('[redis] invalidateCatalogIds failed; skipping', error)
    }
  }

  private async readVersion(catalogItemId: string): Promise<string> {
    const value = await this.client.get(versionKey(catalogItemId))
    return value ?? '0'
  }
}

function versionKey(catalogItemId: string): string {
  return `observations:ver:${catalogItemId}`
}

function listKey(version: string, query: ObservationQuery): string {
  const from = query.from ? query.from.toISOString() : ''
  const to = query.to ? query.to.toISOString() : ''
  return `observations:list:${version}:${query.catalogItemId}:${from}:${to}:${query.offset}:${query.limit}`
}

function toCached(item: AuctionItem): CachedAuctionItem {
  return {
    id: item.id,
    catalogItemId: item.catalogItemId,
    fingerprint: item.fingerprint,
    createdAt: item.createdAt.toISOString(),
    referenceCount: item.referenceCount,
    fields: item.fields,
  }
}

function toEntity(cached: CachedAuctionItem): AuctionItem {
  return new AuctionItem(
    cached.id,
    cached.catalogItemId,
    cached.fingerprint,
    new Date(cached.createdAt),
    cached.referenceCount,
    cached.fields,
  )
}
