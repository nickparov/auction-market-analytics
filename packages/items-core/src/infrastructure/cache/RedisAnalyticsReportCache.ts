import {
  AnalyticsReport,
  type AnalyticsReportStatus,
  type MarketAnalyticsResult,
} from '../../domain/AnalyticsReport.js'
import type { AnalyticsPeriodQuery } from '../../application/ports/AnalyticsReportRepo.js'
import type { AnalyticsReportCache } from '../../application/ports/AnalyticsReportCache.js'
import type { RedisClient } from './connectRedis.js'

const TTL_SECONDS = 5 * 60
const ABSENT = '__absent__'

type CachedAnalyticsReport = {
  id: string
  catalogItemId: string
  from: string
  to: string
  observationsHash: string
  observationCount: number
  status: AnalyticsReportStatus
  createdAt: string
  requestedByUserId?: string
  claimedAt?: string
  claimedBy?: string
  result?: MarketAnalyticsResult
  error?: string
  computedAt?: string
}

// Redis analytics cache: by-id entries + versioned latest-for-period keys.
export class RedisAnalyticsReportCache implements AnalyticsReportCache {
  constructor(private readonly client: RedisClient) {}

  async getById(id: string): Promise<AnalyticsReport | null | undefined> {
    return this.readReport(idKey(id))
  }

  async setById(report: AnalyticsReport): Promise<void> {
    await this.writeReport(idKey(report.id), report)
  }

  async getLatestForPeriod(
    query: AnalyticsPeriodQuery,
  ): Promise<AnalyticsReport | null | undefined> {
    try {
      const version = await this.readPeriodVersion(query)
      const raw = await this.client.get(latestKey(version, query))
      if (!raw) {
        return undefined
      }
      if (raw === ABSENT) {
        return null
      }
      return toEntity(JSON.parse(raw) as CachedAnalyticsReport)
    } catch (error) {
      console.error('[redis] analytics getLatestForPeriod failed; treating as miss', error)
      return undefined
    }
  }

  async setLatestForPeriod(query: AnalyticsPeriodQuery, report: AnalyticsReport): Promise<void> {
    try {
      const version = await this.readPeriodVersion(query)
      await this.client.set(latestKey(version, query), JSON.stringify(toCached(report)), {
        EX: TTL_SECONDS,
      })
    } catch (error) {
      console.error('[redis] analytics setLatestForPeriod failed; skipping', error)
    }
  }

  async invalidateReport(report: {
    id: string
    catalogItemId: string
    from: Date
    to: Date
  }): Promise<void> {
    try {
      const multi = this.client.multi()
      multi.del([idKey(report.id)])
      multi.incr(periodVersionKey(report))
      await multi.exec()
    } catch (error) {
      console.error('[redis] analytics invalidateReport failed; skipping', error)
    }
  }

  private async readReport(key: string): Promise<AnalyticsReport | null | undefined> {
    try {
      const raw = await this.client.get(key)
      if (!raw) {
        return undefined
      }
      if (raw === ABSENT) {
        return null
      }
      return toEntity(JSON.parse(raw) as CachedAnalyticsReport)
    } catch (error) {
      console.error('[redis] analytics readReport failed; treating as miss', error)
      return undefined
    }
  }

  private async writeReport(key: string, report: AnalyticsReport): Promise<void> {
    try {
      await this.client.set(key, JSON.stringify(toCached(report)), { EX: TTL_SECONDS })
    } catch (error) {
      console.error('[redis] analytics writeReport failed; skipping', error)
    }
  }

  private async readPeriodVersion(query: AnalyticsPeriodQuery): Promise<string> {
    const value = await this.client.get(periodVersionKey(query))
    return value ?? '0'
  }
}

function idKey(id: string): string {
  return `analytics:id:${id}`
}

function periodVersionKey(query: {
  catalogItemId: string
  from: Date
  to: Date
}): string {
  return `analytics:ver:${query.catalogItemId}:${query.from.toISOString()}:${query.to.toISOString()}`
}

function latestKey(version: string, query: AnalyticsPeriodQuery): string {
  return `analytics:latest:${version}:${query.catalogItemId}:${query.from.toISOString()}:${query.to.toISOString()}`
}

function toCached(report: AnalyticsReport): CachedAnalyticsReport {
  return {
    id: report.id,
    catalogItemId: report.catalogItemId,
    from: report.from.toISOString(),
    to: report.to.toISOString(),
    observationsHash: report.observationsHash,
    observationCount: report.observationCount,
    status: report.status,
    createdAt: report.createdAt.toISOString(),
    requestedByUserId: report.requestedByUserId,
    claimedAt: report.claimedAt?.toISOString(),
    claimedBy: report.claimedBy,
    result: report.result,
    error: report.error,
    computedAt: report.computedAt?.toISOString(),
  }
}

function toEntity(cached: CachedAnalyticsReport): AnalyticsReport {
  return new AnalyticsReport(
    cached.id,
    cached.catalogItemId,
    new Date(cached.from),
    new Date(cached.to),
    cached.observationsHash,
    cached.observationCount,
    cached.status,
    new Date(cached.createdAt),
    cached.requestedByUserId,
    cached.claimedAt ? new Date(cached.claimedAt) : undefined,
    cached.claimedBy,
    cached.result,
    cached.error,
    cached.computedAt ? new Date(cached.computedAt) : undefined,
  )
}
