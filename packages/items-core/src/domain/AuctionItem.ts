export type AuctionItemFields = {
  Price: number
  TimeLeft: number
  Time: number
  Name: string
  Count: number
  MinimumBid: number
  MinimumIncrement: number
  Buyout: number
  CurrentBid: number
}

export class AuctionItem {
  constructor(
    readonly id: string,
    readonly catalogItemId: string,
    readonly fingerprint: string,
    readonly createdAt: Date,
    readonly referenceCount: number,
    readonly fields: AuctionItemFields,
  ) {}
}

export const NUMERIC_AUCTION_FIELDS = [
  'Price',
  'TimeLeft',
  'Time',
  'Count',
  'MinimumBid',
  'MinimumIncrement',
  'Buyout',
  'CurrentBid',
] as const
