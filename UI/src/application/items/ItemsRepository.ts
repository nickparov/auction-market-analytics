import type { AnalyticsReport } from '../../domain/items/AnalyticsReport'
import type { AuctionObservation } from '../../domain/items/AuctionObservation'
import type { BatchListResponse } from '../../domain/items/BatchRecord'
import type { CatalogItem } from '../../domain/items/CatalogItem'

export type ListObservationsInput = {
  catalogItemId: string
  offset?: number
  limit?: number
  from?: string
  to?: string
}

export type AnalyticsPeriodInput = {
  catalogItemId: string
  from: string
  to: string
}

export interface ItemsRepository {
  searchItems(query: string, limit?: number): Promise<CatalogItem[]>
  getRandomItem(): Promise<CatalogItem | null>
  listObservations(
    input: ListObservationsInput,
  ): Promise<{ items: AuctionObservation[]; hasMore: boolean }>
  listBatches(offset: number, limit: number): Promise<BatchListResponse>
  uploadBatch(file: File, onProgress?: (percent: number) => void): Promise<{ batchId: string }>
  deleteBatch(batchId: string): Promise<void>
  lookupAnalyticsReport(input: AnalyticsPeriodInput): Promise<AnalyticsReport | null>
  generateAnalyticsReport(input: AnalyticsPeriodInput): Promise<AnalyticsReport>
  getAnalyticsReport(analyticsReportId: string): Promise<AnalyticsReport>
}
