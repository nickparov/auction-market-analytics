// Shared RabbitMQ queue names for items API publishers and items-worker consumers.
export const QUEUE_BATCH_PROCESS = 'batch.process'
export const QUEUE_BATCH_DELETE = 'batch.delete'
export const QUEUE_ANALYTICS_REPORT_GENERATE = 'analytics.report.generate'

export function analyticsReportPeriodRoom(
  catalogItemId: string,
  fromIso: string,
  toIso: string,
): string {
  return `analytics-report:${catalogItemId}:${fromIso}:${toIso}`
}
