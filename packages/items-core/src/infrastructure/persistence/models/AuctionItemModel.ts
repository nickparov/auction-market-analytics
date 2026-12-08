import { Schema, model, type InferSchemaType } from 'mongoose'

// Auction dump fields; only Name is required.
// Avoid required:true on String paths that may be '' — Mongoose rejects empty strings.
const auctionItemSchema = new Schema(
  {
    _id: { type: String, required: true },
    catalogItemId: { type: String, required: true, index: true },
    fingerprint: { type: String, required: true, unique: true },
    createdAt: { type: Date, required: true },
    referenceCount: { type: Number, required: true, default: 1 },
    Name: { type: String, required: true },
    Price: { type: Number, default: 0 },
    TimeLeft: { type: Number, default: 0 },
    Time: { type: Number, default: 0 },
    Count: { type: Number, default: 0 },
    MinimumBid: { type: Number, default: 0 },
    MinimumIncrement: { type: Number, default: 0 },
    Buyout: { type: Number, default: 0 },
    CurrentBid: { type: Number, default: 0 },
  },
  { versionKey: false },
)

auctionItemSchema.index({ catalogItemId: 1, createdAt: -1, _id: -1 })
auctionItemSchema.index({ catalogItemId: 1, Time: -1, _id: -1 })

export type AuctionItemDocument = InferSchemaType<typeof auctionItemSchema> & { _id: string }

export const AuctionItemModel = model('AuctionItem', auctionItemSchema, 'auctionItems')
