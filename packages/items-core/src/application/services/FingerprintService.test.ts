import { describe, expect, it } from 'vitest'
import type { AuctionItemFields } from '../../domain/AuctionItem.js'
import { computeAuctionFingerprint } from './FingerprintService.js'

function sampleFields(overrides: Partial<AuctionItemFields> = {}): AuctionItemFields {
  return {
    Price: 100,
    TimeLeft: 1,
    Time: 1,
    Name: 'Gloves',
    Count: 1,
    MinimumBid: 1,
    MinimumIncrement: 1,
    Buyout: 100,
    CurrentBid: 50,
    ...overrides,
  }
}

describe('computeAuctionFingerprint', () => {
  it('is deterministic for identical fields', () => {
    expect(computeAuctionFingerprint(sampleFields())).toBe(computeAuctionFingerprint(sampleFields()))
  })

  it('changes when a business field changes', () => {
    expect(computeAuctionFingerprint(sampleFields({ Price: 200 }))).not.toBe(
      computeAuctionFingerprint(sampleFields({ Price: 100 })),
    )
  })
})
