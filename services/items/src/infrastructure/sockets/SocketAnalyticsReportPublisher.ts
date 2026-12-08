import type { Server } from 'socket.io'
import { analyticsReportPeriodRoom } from '@auction-market/items-core'
import type { AnalyticsReportDto } from '../../application/useCases/analyticsReports/types/AnalyticsReportDto.js'

export class SocketAnalyticsReportPublisher {
  constructor(private readonly io: Server) {}

  publish(report: AnalyticsReportDto): void {
    const room = analyticsReportPeriodRoom(report.catalogItemId, report.from, report.to)
    this.io.to(room).emit('analytics-report-status-update', report)
  }
}
