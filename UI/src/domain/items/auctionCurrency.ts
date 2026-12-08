export type AuctionCurrency = {
  gold: number
  silver: number
  copper: number
}

const MONETARY_FIELDS = [
  'Price',
  'MinimumBid',
  'MinimumIncrement',
  'Buyout',
  'CurrentBid',
] as const

export type MonetaryAuctionField = (typeof MONETARY_FIELDS)[number]

function normalizeCopper(price: number): number {
  if (!Number.isFinite(price) || price <= 0) {
    return 0
  }
  return Math.floor(price)
}

// Decode dump copper integers into gold / silver / copper components (1g = 10000c).
export function decodeCopperPrice(price: number): AuctionCurrency {
  const copperTotal = normalizeCopper(price)
  return {
    gold: Math.floor(copperTotal / 10000),
    silver: Math.floor(copperTotal / 100) % 100,
    copper: copperTotal % 100,
  }
}

export function toDecimalGold(price: number): number {
  return normalizeCopper(price) / 10000
}

export function formatAuctionCurrency(price: number): string {
  const { gold, silver, copper } = decodeCopperPrice(price)
  return `${gold}g ${silver}s ${copper}c`
}

export function isMonetaryAuctionField(field: string): field is MonetaryAuctionField {
  return (MONETARY_FIELDS as readonly string[]).includes(field)
}
