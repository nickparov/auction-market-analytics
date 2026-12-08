import type { AuctionItem, AuctionItemFields } from '../../domain/AuctionItem.js'

export type ObservationQuery = {
  catalogItemId: string
  offset: number
  limit: number
  from?: Date
  to?: Date
}

export type AuctionUpsertEntry = {
  fingerprint: string
  catalogItemId: string
  fields: AuctionItemFields
  occurrences: number
}

export type AuctionUpsertResult = {
  fingerprint: string
  id: string
  wasNew: boolean
}

export type ReferenceCountDelta = {
  id: string
  by: number
}

export interface AuctionItemRepo {
  findByFingerprint(fingerprint: string): Promise<AuctionItem | null>
  create(item: AuctionItem): Promise<AuctionItem>
  // Upsert by fingerprint ($setOnInsert fields, $inc referenceCount). One round-trip per chunk.
  upsertByFingerprints(entries: AuctionUpsertEntry[]): Promise<AuctionUpsertResult[]>
  incrementReferenceCount(id: string, by?: number): Promise<AuctionItem>
  decrementReferenceCount(id: string, by?: number): Promise<AuctionItem | null>
  // Bulk $inc referenceCount; returns catalogItemIds for the touched auctions (before orphan delete).
  bulkDecrementReferenceCounts(entries: ReferenceCountDelta[]): Promise<string[]>
  deleteIfUnreferenced(id: string): Promise<boolean>
  deleteUnreferenced(ids: string[]): Promise<number>
  listByCatalogItem(query: ObservationQuery): Promise<AuctionItem[]>
  listFingerprintsByCatalogItem(query: Omit<ObservationQuery, 'offset' | 'limit'>): Promise<string[]>
  countByCatalogItem(catalogItemId: string): Promise<number>
}
