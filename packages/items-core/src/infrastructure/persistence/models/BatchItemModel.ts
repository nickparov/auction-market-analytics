import { Schema, model, type InferSchemaType } from 'mongoose'

const batchItemSchema = new Schema(
  {
    batchId: { type: String, required: true },
    itemId: { type: String, required: true },
    occurrences: { type: Number, required: true, default: 1 },
    wasNew: { type: Boolean, required: true },
  },
  { versionKey: false },
)

batchItemSchema.index({ batchId: 1, itemId: 1 }, { unique: true })
batchItemSchema.index({ batchId: 1 })

export type BatchItemDocument = InferSchemaType<typeof batchItemSchema>

export const BatchItemModel = model('BatchItem', batchItemSchema, 'batchItems')
