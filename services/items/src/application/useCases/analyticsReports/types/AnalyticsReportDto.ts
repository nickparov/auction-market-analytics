import type { AnalyticsReport, MarketAnalyticsResult } from '@auction-market/items-core'

export type AnalyticsReportDto = {
  analyticsReportId: string
  catalogItemId: string
  from: string
  to: string
  observationsHash: string
  observationCount: number
  status: AnalyticsReport['status']
  createdAt: string
  requestedByUserId?: string
  result?: MarketAnalyticsResult
  error?: string
  computedAt?: string
  stale?: boolean
}

export function toAnalyticsReportDto(
  report: AnalyticsReport,
  options?: { stale?: boolean },
): AnalyticsReportDto {
  return {
    analyticsReportId: report.id,
    catalogItemId: report.catalogItemId,
    from: report.from.toISOString(),
    to: report.to.toISOString(),
    observationsHash: report.observationsHash,
    observationCount: report.observationCount,
    status: report.status,
    createdAt: report.createdAt.toISOString(),
    requestedByUserId: report.requestedByUserId,
    result: report.result,
    error: report.error,
    computedAt: report.computedAt?.toISOString(),
    stale: options?.stale,
  }
}
