import type { AuctionItem } from '../../domain/AuctionItem.js'
import type { ObservationQuery } from './AuctionItemRepo.js'

// Cache for paginated observation lists keyed by catalog item + period + page.
export interface ObservationListCache {
  getList(query: ObservationQuery): Promise<AuctionItem[] | null>
  setList(query: ObservationQuery, items: AuctionItem[]): Promise<void>
  invalidateCatalogIds(ids: string[]): Promise<void>
}
