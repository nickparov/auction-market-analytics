import { Schema, model, type InferSchemaType } from 'mongoose'

const batchHistorySchema = new Schema(
  {
    _id: { type: String, required: true },
    userId: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'completed', 'failed', 'deleting'],
    },
    totalItems: { type: Number, required: true, default: 0 },
    processedItems: { type: Number, required: true, default: 0 },
    newItems: { type: Number, required: true, default: 0 },
    createdAt: { type: Date, required: true },
    completedAt: { type: Date },
    error: { type: String },
    stagedFilePath: { type: String, required: true },
    // Client-generated key so double-submit / retry reuse the same batch row.
    idempotencyKey: { type: String },
    // Worker lease fields: claim sets these; reclaim clears them when the lease expires.
    claimedAt: { type: Date },
    claimedBy: { type: String },
  },
  { versionKey: false },
)

batchHistorySchema.index({ userId: 1, createdAt: -1, _id: -1 })
batchHistorySchema.index({ status: 1, createdAt: 1 })
batchHistorySchema.index({ status: 1, claimedAt: 1 })
batchHistorySchema.index(
  { userId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
)

export type BatchHistoryDocument = InferSchemaType<typeof batchHistorySchema> & { _id: string }

export const BatchHistoryModel = model('BatchHistory', batchHistorySchema, 'batchHistory')
