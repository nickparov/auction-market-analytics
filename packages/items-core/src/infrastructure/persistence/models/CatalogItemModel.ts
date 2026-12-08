import { Schema, model, type InferSchemaType } from 'mongoose'

const catalogItemSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    normalizedName: { type: String, required: true },
    createdAt: { type: Date, required: true },
  },
  { versionKey: false },
)

catalogItemSchema.index({ normalizedName: 1 }, { unique: true })

export type CatalogItemDocument = InferSchemaType<typeof catalogItemSchema> & { _id: string }

export const CatalogItemModel = model('CatalogItem', catalogItemSchema, 'catalogItems')
