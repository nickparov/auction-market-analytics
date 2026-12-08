import { randomUUID } from 'node:crypto'
import {
  AnalyticsReport,
  computeObservationsHash,
  QUEUE_ANALYTICS_REPORT_GENERATE,
  type AnalyticsReportRepo,
  type AuctionItemRepo,
} from '@auction-market/items-core'
import type { JobQueuePublisher } from '../../ports/JobQueuePublisher.js'
import { toAnalyticsReportDto, type AnalyticsReportDto } from './types/AnalyticsReportDto.js'

export type GenerateAnalyticsReportInput = {
  userId: string
  catalogItemId: string
  from: Date
  to: Date
}

// Create or reuse analytics work for a period; enqueue only when computation is needed.
export class GenerateAnalyticsReportUseCase {
  constructor(
    private readonly analyticsReportRepo: AnalyticsReportRepo,
    private readonly auctionItemRepo: AuctionItemRepo,
    private readonly jobQueue: JobQueuePublisher,
  ) {}

  async execute(input: GenerateAnalyticsReportInput): Promise<AnalyticsReportDto> {
    const period = {
      catalogItemId: input.catalogItemId,
      from: input.from,
      to: input.to,
    }

    const inFlight = await this.analyticsReportRepo.findInFlightForPeriod(period)
    if (inFlight) {
      return toAnalyticsReportDto(inFlight)
    }

    const fingerprints = await this.auctionItemRepo.listFingerprintsByCatalogItem(period)
    const observationsHash = computeObservationsHash(fingerprints)
    const completed = await this.analyticsReportRepo.findLatestForPeriod(period)
    if (completed && completed.observationsHash === observationsHash) {
      return toAnalyticsReportDto(completed)
    }

    const report = new AnalyticsReport(
      randomUUID(),
      input.catalogItemId,
      input.from,
      input.to,
      observationsHash,
      fingerprints.length,
      'pending',
      new Date(),
      input.userId,
    )
    await this.analyticsReportRepo.create(report)
    await this.jobQueue.publish(QUEUE_ANALYTICS_REPORT_GENERATE, {
      analyticsReportId: report.id,
    })
    return toAnalyticsReportDto(report)
  }
}
