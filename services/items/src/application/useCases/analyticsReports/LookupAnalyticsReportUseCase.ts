import {
  computeObservationsHash,
  type AnalyticsReportRepo,
  type AuctionItemRepo,
} from '@auction-market/items-core'
import { toAnalyticsReportDto, type AnalyticsReportDto } from './types/AnalyticsReportDto.js'

export type LookupAnalyticsReportInput = {
  catalogItemId: string
  from: Date
  to: Date
}

export type LookupAnalyticsReportOutput = {
  report: AnalyticsReportDto | null
}

// Shared hydrate: return in-flight or fresh completed report for the period.
export class LookupAnalyticsReportUseCase {
  constructor(
    private readonly analyticsReportRepo: AnalyticsReportRepo,
    private readonly auctionItemRepo: AuctionItemRepo,
  ) {}

  async execute(input: LookupAnalyticsReportInput): Promise<LookupAnalyticsReportOutput> {
    const inFlight = await this.analyticsReportRepo.findInFlightForPeriod(input)
    if (inFlight) {
      return { report: toAnalyticsReportDto(inFlight) }
    }

    const fingerprints = await this.auctionItemRepo.listFingerprintsByCatalogItem(input)
    const observationsHash = computeObservationsHash(fingerprints)
    const completed = await this.analyticsReportRepo.findLatestForPeriod(input)
    if (!completed) {
      return { report: null }
    }
    if (completed.observationsHash !== observationsHash) {
      return { report: toAnalyticsReportDto(completed, { stale: true }) }
    }
    return { report: toAnalyticsReportDto(completed) }
  }
}
