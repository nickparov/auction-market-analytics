import type { AnalyticsReportRepo } from '@auction-market/items-core'
import { NotFoundError } from '../../../shared/errors/ItemsErrors.js'
import { toAnalyticsReportDto, type AnalyticsReportDto } from './types/AnalyticsReportDto.js'

export class GetAnalyticsReportUseCase {
  constructor(private readonly analyticsReportRepo: AnalyticsReportRepo) {}

  async execute(analyticsReportId: string): Promise<AnalyticsReportDto> {
    const report = await this.analyticsReportRepo.findById(analyticsReportId)
    if (!report) {
      throw new NotFoundError('Analytics report not found')
    }
    return toAnalyticsReportDto(report)
  }
}
