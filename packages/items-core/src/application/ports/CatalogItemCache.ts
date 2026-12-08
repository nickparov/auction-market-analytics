import type { CatalogItem } from '../../domain/CatalogItem.js'

// Cache for catalog lookups and substring search results.
export interface CatalogItemCache {
  getById(id: string): Promise<CatalogItem | null | undefined>
  setById(item: CatalogItem): Promise<void>
  getByNormalizedName(normalizedName: string): Promise<CatalogItem | null | undefined>
  setByNormalizedName(item: CatalogItem): Promise<void>
  getSearch(substring: string, limit: number): Promise<CatalogItem[] | null>
  setSearch(substring: string, limit: number, items: CatalogItem[]): Promise<void>
  invalidateItems(items: Array<{ id: string; normalizedName?: string }>): Promise<void>
  invalidateAllSearches(): Promise<void>
}
