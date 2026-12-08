import { Schema, model, type InferSchemaType } from 'mongoose'

const analyticsReportSchema = new Schema(
  {
    _id: { type: String, required: true },
    catalogItemId: { type: String, required: true },
    from: { type: Date, required: true },
    to: { type: Date, required: true },
    observationsHash: { type: String, required: true },
    observationCount: { type: Number, required: true, default: 0 },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'completed', 'failed'],
    },
    createdAt: { type: Date, required: true },
    requestedByUserId: { type: String },
    claimedAt: { type: Date },
    claimedBy: { type: String },
    result: { type: Schema.Types.Mixed },
    error: { type: String },
    computedAt: { type: Date },
  },
  { versionKey: false },
)

analyticsReportSchema.index({ catalogItemId: 1, from: 1, to: 1, status: 1, computedAt: -1 })
analyticsReportSchema.index({ status: 1, claimedAt: 1 })

export type AnalyticsReportDocument = InferSchemaType<typeof analyticsReportSchema> & {
  _id: string
}

export const AnalyticsReportModel = model(
  'AnalyticsReport',
  analyticsReportSchema,
  'analyticsReports',
)
