import { AnalyticsReport } from '../../domain/AnalyticsReport.js'
import type { MarketAnalyticsResult } from '../../domain/AnalyticsReport.js'
import type {
  AnalyticsPeriodQuery,
  AnalyticsReportRepo,
} from '../../application/ports/AnalyticsReportRepo.js'
import { AnalyticsReportModel } from './models/AnalyticsReportModel.js'

export class MongoAnalyticsReportRepo implements AnalyticsReportRepo {
  async create(report: AnalyticsReport): Promise<AnalyticsReport> {
    await AnalyticsReportModel.create({
      _id: report.id,
      catalogItemId: report.catalogItemId,
      from: report.from,
      to: report.to,
      observationsHash: report.observationsHash,
      observationCount: report.observationCount,
      status: report.status,
      createdAt: report.createdAt,
      requestedByUserId: report.requestedByUserId,
    })
    return report
  }

  async findById(id: string): Promise<AnalyticsReport | null> {
    const document = await AnalyticsReportModel.findById(id).lean()
    return document ? this.toEntity(document) : null
  }

  async findLatestForPeriod(query: AnalyticsPeriodQuery): Promise<AnalyticsReport | null> {
    const document = await AnalyticsReportModel.findOne({
      catalogItemId: query.catalogItemId,
      from: query.from,
      to: query.to,
      status: 'completed',
    })
      .sort({ computedAt: -1, _id: -1 })
      .lean()
    return document ? this.toEntity(document) : null
  }

  async findInFlightForPeriod(query: AnalyticsPeriodQuery): Promise<AnalyticsReport | null> {
    const document = await AnalyticsReportModel.findOne({
      catalogItemId: query.catalogItemId,
      from: query.from,
      to: query.to,
      status: { $in: ['pending', 'processing'] },
    })
      .sort({ createdAt: -1, _id: -1 })
      .lean()
    return document ? this.toEntity(document) : null
  }

  async claimById(
    id: string,
    workerId: string,
    staleBefore: Date,
  ): Promise<AnalyticsReport | null> {
    const document = await AnalyticsReportModel.findOneAndUpdate(
      {
        _id: id,
        $or: [
          { status: 'pending' },
          { status: 'processing', claimedAt: { $lt: staleBefore } },
        ],
      },
      {
        $set: {
          status: 'processing',
          claimedAt: new Date(),
          claimedBy: workerId,
        },
      },
      { returnDocument: 'after' },
    ).lean()
    return document ? this.toEntity(document) : null
  }

  async touchClaim(id: string): Promise<void> {
    await AnalyticsReportModel.updateOne({ _id: id }, { $set: { claimedAt: new Date() } })
  }

  async markCompleted(
    id: string,
    result: MarketAnalyticsResult,
    computedAt: Date,
  ): Promise<AnalyticsReport> {
    const document = await AnalyticsReportModel.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'completed',
          result,
          computedAt,
          error: null,
        },
        $unset: { claimedAt: 1, claimedBy: 1 },
      },
      { returnDocument: 'after' },
    ).lean()
    if (!document) {
      throw new Error(`Analytics report ${id} not found`)
    }
    return this.toEntity(document)
  }

  async markFailed(id: string, error: string): Promise<AnalyticsReport> {
    const document = await AnalyticsReportModel.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'failed',
          error,
        },
        $unset: { claimedAt: 1, claimedBy: 1 },
      },
      { returnDocument: 'after' },
    ).lean()
    if (!document) {
      throw new Error(`Analytics report ${id} not found`)
    }
    return this.toEntity(document)
  }

  async updateStatus(id: string, status: AnalyticsReport['status']): Promise<AnalyticsReport> {
    const document = await AnalyticsReportModel.findByIdAndUpdate(
      id,
      { $set: { status } },
      { returnDocument: 'after' },
    ).lean()
    if (!document) {
      throw new Error(`Analytics report ${id} not found`)
    }
    return this.toEntity(document)
  }

  private toEntity(document: Record<string, unknown> & { _id: string }): AnalyticsReport {
    return new AnalyticsReport(
      document._id,
      String(document.catalogItemId),
      new Date(document.from as Date),
      new Date(document.to as Date),
      String(document.observationsHash),
      Number(document.observationCount),
      document.status as AnalyticsReport['status'],
      new Date(document.createdAt as Date),
      document.requestedByUserId ? String(document.requestedByUserId) : undefined,
      document.claimedAt ? new Date(document.claimedAt as Date) : undefined,
      document.claimedBy ? String(document.claimedBy) : undefined,
      (document.result as MarketAnalyticsResult | undefined) ?? undefined,
      document.error ? String(document.error) : undefined,
      document.computedAt ? new Date(document.computedAt as Date) : undefined,
    )
  }
}
