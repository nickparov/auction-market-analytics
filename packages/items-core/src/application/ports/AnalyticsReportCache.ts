import type { AnalyticsReport } from '../../domain/AnalyticsReport.js'
import type { AnalyticsPeriodQuery } from './AnalyticsReportRepo.js'

// Cache for completed/by-id analytics report reads.
export interface AnalyticsReportCache {
  getById(id: string): Promise<AnalyticsReport | null | undefined>
  setById(report: AnalyticsReport): Promise<void>
  getLatestForPeriod(query: AnalyticsPeriodQuery): Promise<AnalyticsReport | null | undefined>
  setLatestForPeriod(query: AnalyticsPeriodQuery, report: AnalyticsReport): Promise<void>
  invalidateReport(report: {
    id: string
    catalogItemId: string
    from: Date
    to: Date
  }): Promise<void>
}
