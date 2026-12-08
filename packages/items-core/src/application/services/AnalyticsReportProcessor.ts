import type { AnalyticsReportRepo } from '../ports/AnalyticsReportRepo.js'
import type { AuctionItemRepo } from '../ports/AuctionItemRepo.js'
import { computeMarketAnalytics } from './computeMarketAnalytics.js'

const PAGE_SIZE = 500

// Loads period observations and writes completed/failed analytics onto the report row.
export class AnalyticsReportProcessor {
  constructor(
    private readonly analyticsReportRepo: AnalyticsReportRepo,
    private readonly auctionItemRepo: AuctionItemRepo,
  ) {}

  async processReport(reportId: string): Promise<void> {
    const report = await this.analyticsReportRepo.findById(reportId)
    if (!report) {
      console.log(`[analytics ${reportId}] missing report`)
      return
    }

    try {
      const observations = await this.loadAllObservations(
        report.catalogItemId,
        report.from,
        report.to,
      )
      const result = computeMarketAnalytics({
        catalogItemId: report.catalogItemId,
        from: report.from,
        to: report.to,
        observations,
      })
      await this.analyticsReportRepo.markCompleted(reportId, result, new Date())
      console.log(`[analytics ${reportId}] completed observations=${observations.length}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Analytics failed'
      await this.analyticsReportRepo.markFailed(reportId, message)
      console.error(`[analytics ${reportId}] failed: ${message}`)
    }
  }

  private async loadAllObservations(catalogItemId: string, from: Date, to: Date) {
    const items = []
    let offset = 0
    for (;;) {
      const page = await this.auctionItemRepo.listByCatalogItem({
        catalogItemId,
        from,
        to,
        offset,
        limit: PAGE_SIZE,
      })
      items.push(...page)
      if (page.length < PAGE_SIZE) {
        break
      }
      offset += PAGE_SIZE
    }
    return items
  }
}
