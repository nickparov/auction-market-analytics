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

export type NumericAuctionField = (typeof NUMERIC_AUCTION_FIELDS)[number]
