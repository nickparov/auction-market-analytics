import type {
  AnalyticsReport,
  AnalyticsReportStatus,
  MarketAnalyticsResult,
} from '../../domain/AnalyticsReport.js'

export type AnalyticsPeriodQuery = {
  catalogItemId: string
  from: Date
  to: Date
}

export interface AnalyticsReportRepo {
  create(report: AnalyticsReport): Promise<AnalyticsReport>
  findById(id: string): Promise<AnalyticsReport | null>
  findLatestForPeriod(query: AnalyticsPeriodQuery): Promise<AnalyticsReport | null>
  findInFlightForPeriod(query: AnalyticsPeriodQuery): Promise<AnalyticsReport | null>
  claimById(id: string, workerId: string, staleBefore: Date): Promise<AnalyticsReport | null>
  touchClaim(id: string): Promise<void>
  markCompleted(id: string, result: MarketAnalyticsResult, computedAt: Date): Promise<AnalyticsReport>
  markFailed(id: string, error: string): Promise<AnalyticsReport>
  updateStatus(id: string, status: AnalyticsReportStatus): Promise<AnalyticsReport>
}
