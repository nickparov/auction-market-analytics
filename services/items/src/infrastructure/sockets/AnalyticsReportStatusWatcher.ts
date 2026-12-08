import type { ChangeStream } from 'mongodb'
import { AnalyticsReport, watchAnalyticsReports } from '@auction-market/items-core'
import { toAnalyticsReportDto } from '../../application/useCases/analyticsReports/types/AnalyticsReportDto.js'
import type { SocketAnalyticsReportPublisher } from './SocketAnalyticsReportPublisher.js'

// Relays analytics report document changes to the shared catalogItemId+from+to socket room.
export class AnalyticsReportStatusWatcher {
  private changeStream: ChangeStream | null = null

  constructor(private readonly publisher: SocketAnalyticsReportPublisher) {}

  start(): void {
    this.openStream()
  }

  async stop(): Promise<void> {
    if (this.changeStream) {
      await this.changeStream.close()
    }
    this.changeStream = null
  }

  private openStream(): void {
    const changeStream = watchAnalyticsReports([], { fullDocument: 'updateLookup' })
    this.changeStream = changeStream

    changeStream.on('change', (change) => {
      if (
        change.operationType !== 'insert' &&
        change.operationType !== 'update' &&
        change.operationType !== 'replace'
      ) {
        return
      }
      const document = change.fullDocument as Record<string, unknown> & { _id: string } | undefined
      if (!document) {
        return
      }

      const report = new AnalyticsReport(
        document._id,
        String(document.catalogItemId),
        new Date(document.from as Date),
        new Date(document.to as Date),
        String(document.observationsHash),
        Number(document.observationCount),
        document.status as AnalyticsReport['status'],
        new Date(document.createdAt as Date),
        document.requestedByUserId ? String(document.requestedByUserId) : undefined,
        undefined,
        undefined,
        document.result as AnalyticsReport['result'],
        document.error ? String(document.error) : undefined,
        document.computedAt ? new Date(document.computedAt as Date) : undefined,
      )

      this.publisher.publish(toAnalyticsReportDto(report))
    })

    changeStream.on('error', (error) => {
      console.error('analytics report change stream error', error)
      this.restart()
    })
  }

  private restart(): void {
    void this.stop().then(() => {
      setTimeout(() => this.start(), 2000)
    })
  }
}
