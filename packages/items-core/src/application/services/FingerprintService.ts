import { createHash } from 'node:crypto'
import type { AuctionItemFields } from '../../domain/AuctionItem.js'

const FINGERPRINT_KEYS: readonly (keyof AuctionItemFields)[] = [
  'Price',
  'TimeLeft',
  'Time',
  'Name',
  'Count',
  'MinimumBid',
  'MinimumIncrement',
  'Buyout',
  'CurrentBid',
]

// Stable id for one auction listing: hash a fixed key order of its fields so duplicates match across uploads.
export function computeAuctionFingerprint(fields: AuctionItemFields): string {
  const canonical: Record<string, unknown> = {}
  for (const key of FINGERPRINT_KEYS) {
    canonical[key] = fields[key]
  }

  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex')
}
