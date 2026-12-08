import type { ChangeStream, ChangeStreamOptions, Document } from 'mongodb'
import { AnalyticsReportModel } from './models/AnalyticsReportModel.js'

export function watchAnalyticsReports(
  pipeline: Document[] = [],
  options?: ChangeStreamOptions,
): ChangeStream {
  return AnalyticsReportModel.watch(pipeline, options)
}
