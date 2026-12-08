export type AnalyticsReportStatus = 'pending' | 'processing' | 'completed' | 'failed'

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
    history: {
      observedAt: string
      medianUnitBuyout: number | null
      minimumUnitBuyout: number | null
      p25UnitBuyout: number | null
      p75UnitBuyout: number | null
      movingAverage: number | null
      listingCount: number
    }[]
    interpretation: string
  }
  outlook: {
    direction: 'rising' | 'stable' | 'falling' | 'uncertain'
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
    condition: 'scarce' | 'balanced' | 'oversupplied' | 'unknown'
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

export type AnalyticsReport = {
  analyticsReportId: string
  catalogItemId: string
  from: string
  to: string
  observationsHash: string
  observationCount: number
  status: AnalyticsReportStatus
  createdAt: string
  requestedByUserId?: string
  result?: MarketAnalyticsResult
  error?: string
  computedAt?: string
  stale?: boolean
}
