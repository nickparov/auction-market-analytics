export type AnalyticsReportStatus = 'pending' | 'processing' | 'completed' | 'failed'

export type Direction = 'rising' | 'stable' | 'falling' | 'uncertain'
export type SupplyCondition = 'scarce' | 'balanced' | 'oversupplied' | 'unknown'

export type PricePoint = {
  observedAt: string
  medianUnitBuyout: number | null
  minimumUnitBuyout: number | null
  p25UnitBuyout: number | null
  p75UnitBuyout: number | null
  movingAverage: number | null
  listingCount: number
}

export type MarketAnalyticsResult = {
  itemId: string
  marketId: string
  observedAt: string | null
  dataQuality: {
    snapshotAvailable: boolean
    snapshotComplete: boolean
    historicalCoverageSufficient: boolean
    stale: boolean | null
    observationCount: number
    warnings: string[]
  }
  price: {
    median: number | null
    minimum: number | null
    weightedAverage: number | null
    changePct: number | null
    p25: number | null
    p75: number | null
    volatility: number | null
    history: PricePoint[]
    interpretation: string
  }
  outlook: {
    direction: Direction
    momentum: 'positive' | 'neutral' | 'negative' | 'unknown'
    horizonHours: number | null
    expectedRange: { low: number; high: number } | null
    probabilities: { up: number; stable: number; down: number } | null
    reliability: 'low' | 'moderate' | 'high' | 'insufficient'
    reasons: string[]
    method: 'heuristic' | 'validated-model' | 'unavailable'
  }
  supply: {
    availableQuantity: number | null
    activeAuctions: number | null
    changePct: number | null
    condition: SupplyCondition
    priceBuckets: {
      minPrice: number
      maxPrice: number
      quantity: number
      listingCount: number
    }[]
    interpretation: string
  }
  opportunities: {
    listingId: string
    quantity: number
    unitBuyout: number
    totalBuyout: number
    referenceUnitPrice: number
    discountPct: number
    estimatedProfit: number
    estimatedRoiPct: number
    historicalOnly: boolean
  }[]
}

export class AnalyticsReport {
  constructor(
    readonly id: string,
    readonly catalogItemId: string,
    readonly from: Date,
    readonly to: Date,
    readonly observationsHash: string,
    readonly observationCount: number,
    readonly status: AnalyticsReportStatus,
    readonly createdAt: Date,
    readonly requestedByUserId?: string,
    readonly claimedAt?: Date,
    readonly claimedBy?: string,
    readonly result?: MarketAnalyticsResult,
    readonly error?: string,
    readonly computedAt?: Date,
  ) {}
}
