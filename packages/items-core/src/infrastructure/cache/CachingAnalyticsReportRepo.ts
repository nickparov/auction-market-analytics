import type {
  AnalyticsReport,
  AnalyticsReportStatus,
  MarketAnalyticsResult,
} from '../../domain/AnalyticsReport.js'
import type {
  AnalyticsPeriodQuery,
  AnalyticsReportRepo,
} from '../../application/ports/AnalyticsReportRepo.js'
import type { AnalyticsReportCache } from '../../application/ports/AnalyticsReportCache.js'

// Decorates AnalyticsReportRepo: caches findById / findLatestForPeriod; skips in-flight and claims.
export class CachingAnalyticsReportRepo implements AnalyticsReportRepo {
  constructor(
    private readonly inner: AnalyticsReportRepo,
    private readonly cache: AnalyticsReportCache,
  ) {}

  async create(report: AnalyticsReport): Promise<AnalyticsReport> {
    const created = await this.inner.create(report)
    await this.cache.invalidateReport(created)
    return created
  }

  async findById(id: string): Promise<AnalyticsReport | null> {
    const cached = await this.cache.getById(id)
    if (cached !== undefined) {
      return cached
    }
    const report = await this.inner.findById(id)
    if (report) {
      await this.cache.setById(report)
    }
    return report
  }

  async findLatestForPeriod(query: AnalyticsPeriodQuery): Promise<AnalyticsReport | null> {
    const cached = await this.cache.getLatestForPeriod(query)
    if (cached !== undefined) {
      return cached
    }
    const report = await this.inner.findLatestForPeriod(query)
    if (report) {
      await this.cache.setLatestForPeriod(query, report)
      await this.cache.setById(report)
    }
    return report
  }

  findInFlightForPeriod(query: AnalyticsPeriodQuery): Promise<AnalyticsReport | null> {
    return this.inner.findInFlightForPeriod(query)
  }

  async claimById(
    id: string,
    workerId: string,
    staleBefore: Date,
  ): Promise<AnalyticsReport | null> {
    const claimed = await this.inner.claimById(id, workerId, staleBefore)
    if (claimed) {
      await this.cache.invalidateReport(claimed)
    }
    return claimed
  }

  touchClaim(id: string): Promise<void> {
    return this.inner.touchClaim(id)
  }

  async markCompleted(
    id: string,
    result: MarketAnalyticsResult,
    computedAt: Date,
  ): Promise<AnalyticsReport> {
    const report = await this.inner.markCompleted(id, result, computedAt)
    await this.cache.invalidateReport(report)
    return report
  }

  async markFailed(id: string, error: string): Promise<AnalyticsReport> {
    const report = await this.inner.markFailed(id, error)
    await this.cache.invalidateReport(report)
    return report
  }

  async updateStatus(id: string, status: AnalyticsReportStatus): Promise<AnalyticsReport> {
    const report = await this.inner.updateStatus(id, status)
    await this.cache.invalidateReport(report)
    return report
  }
}
