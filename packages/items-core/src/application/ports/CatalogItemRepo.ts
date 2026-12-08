import type { CatalogItem } from '../../domain/CatalogItem.js'

export type CatalogIdentity = {
  name: string
  normalizedName: string
}

export function catalogIdentityKey(normalizedName: string): string {
  return normalizedName
}

export interface CatalogItemRepo {
  findByIdentity(normalizedName: string): Promise<CatalogItem | null>
  create(item: CatalogItem): Promise<CatalogItem>
  // Resolve many identities to catalog ids (find existing, insert missing). Key: normalizedName.
  resolveIdentities(identities: CatalogIdentity[]): Promise<Map<string, string>>
  searchByNormalizedSubstring(substring: string, limit: number): Promise<CatalogItem[]>
  findRandom(): Promise<CatalogItem | null>
  findById(id: string): Promise<CatalogItem | null>
  deleteIfUnused(id: string): Promise<void>
  // Delete catalogs among ids that have zero remaining auction observations.
  deleteUnused(ids: string[]): Promise<number>
}
