import type { AuctionItem } from '../../domain/AuctionItem.js'
import type { MarketAnalyticsResult } from '../../domain/AnalyticsReport.js'

const FEE_RATE = 0.05
const MIN_DISCOUNT_PCT = 10
const MIN_ROI_PCT = 5

// Heuristic market analytics from period observations (historical / listing-based, not live AH snapshot).
export function computeMarketAnalytics(input: {
  catalogItemId: string
  from: Date
  to: Date
  observations: AuctionItem[]
}): MarketAnalyticsResult {
  const { catalogItemId, observations } = input
  const warnings: string[] = []
  const withBuyout = observations.filter((item) => item.fields.Buyout > 0 && item.fields.Count > 0)
  if (withBuyout.length < observations.length) {
    warnings.push('Listings without a positive buyout were excluded from price metrics.')
  }

  const unitPrices = withBuyout
    .map((item) => ({
      item,
      unitBuyout: item.fields.Buyout / item.fields.Count,
    }))
    .sort((a, b) => a.unitBuyout - b.unitBuyout)

  const prices = unitPrices.map((entry) => entry.unitBuyout)
  const median = percentile(prices, 0.5)
  const minimum = prices.length > 0 ? prices[0]! : null
  const p25 = percentile(prices, 0.25)
  const p75 = percentile(prices, 0.75)
  const weightedAverage = weightedAvg(withBuyout)
  const history = buildHistory(withBuyout)
  const changePct = historyChangePct(history)
  const volatility = historyVolatility(history)
  const direction = outlookDirection(changePct, history.length)
  const availableQuantity = withBuyout.reduce((sum, item) => sum + item.fields.Count, 0)
  const priceBuckets = buildPriceBuckets(unitPrices)
  const opportunities =
    median === null
      ? []
      : unitPrices
          .filter((entry) => {
            const discountPct = (1 - entry.unitBuyout / median) * 100
            if (discountPct < MIN_DISCOUNT_PCT) {
              return false
            }
            const gross = median * entry.item.fields.Count
            const net = gross * (1 - FEE_RATE)
            const profit = net - entry.item.fields.Buyout
            const roi = (profit / entry.item.fields.Buyout) * 100
            return roi >= MIN_ROI_PCT
          })
          .map((entry) => {
            const discountPct = (1 - entry.unitBuyout / median) * 100
            const gross = median * entry.item.fields.Count
            const net = gross * (1 - FEE_RATE)
            const profit = net - entry.item.fields.Buyout
            const roi = (profit / entry.item.fields.Buyout) * 100
            return {
              listingId: entry.item.id,
              quantity: entry.item.fields.Count,
              unitBuyout: entry.unitBuyout,
              totalBuyout: entry.item.fields.Buyout,
              referenceUnitPrice: median,
              discountPct,
              estimatedProfit: profit,
              estimatedRoiPct: roi,
              historicalOnly: true,
            }
          })
          .sort((a, b) => b.estimatedProfit - a.estimatedProfit)
          .slice(0, 20)

  return {
    itemId: catalogItemId,
    marketId: 'default',
    observedAt:
      withBuyout[0] != null
        ? new Date(withBuyout[0].fields.Time * 1000).toISOString()
        : null,
    dataQuality: {
      snapshotAvailable: false,
      snapshotComplete: false,
      historicalCoverageSufficient: history.length >= 3,
      stale: null,
      observationCount: observations.length,
      warnings,
    },
    price: {
      median,
      minimum,
      weightedAverage,
      changePct,
      p25,
      p75,
      volatility,
      history,
      interpretation: priceInterpretation(changePct, history.length, volatility),
    },
    outlook: {
      direction,
      momentum:
        changePct === null
          ? 'unknown'
          : changePct > 2
            ? 'positive'
            : changePct < -2
              ? 'negative'
              : 'neutral',
      horizonHours: null,
      expectedRange: p25 !== null && p75 !== null ? { low: p25, high: p75 } : null,
      probabilities: null,
      reliability: history.length >= 8 ? 'moderate' : history.length >= 3 ? 'low' : 'insufficient',
      reasons: outlookReasons(direction, changePct, availableQuantity),
      method: 'heuristic',
    },
    supply: {
      availableQuantity,
      activeAuctions: withBuyout.length,
      changePct: null,
      condition: 'unknown',
      priceBuckets,
      interpretation:
        'Recorded quantity by asking price over the selected period (not a single AH snapshot).',
    },
    opportunities,
  }
}

function weightedAvg(items: AuctionItem[]): number | null {
  let totalBuyout = 0
  let totalCount = 0
  for (const item of items) {
    totalBuyout += item.fields.Buyout
    totalCount += item.fields.Count
  }
  if (totalCount <= 0) {
    return null
  }
  return totalBuyout / totalCount
}

function percentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) {
    return null
  }
  if (sorted.length === 1) {
    return sorted[0]!
  }
  const index = (sorted.length - 1) * p
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  if (lower === upper) {
    return sorted[lower]!
  }
  const weight = index - lower
  return sorted[lower]! * (1 - weight) + sorted[upper]! * weight
}

function buildHistory(items: AuctionItem[]) {
  const byDay = new Map<string, number[]>()
  for (const item of items) {
    if (item.fields.Buyout <= 0 || item.fields.Count <= 0) {
      continue
    }
    const day = new Date(item.fields.Time * 1000).toISOString().slice(0, 10)
    const list = byDay.get(day) ?? []
    list.push(item.fields.Buyout / item.fields.Count)
    byDay.set(day, list)
  }

  const days = [...byDay.keys()].sort()
  const points = days.map((day) => {
    const prices = (byDay.get(day) ?? []).sort((a, b) => a - b)
    return {
      observedAt: `${day}T00:00:00.000Z`,
      medianUnitBuyout: percentile(prices, 0.5),
      minimumUnitBuyout: prices[0] ?? null,
      p25UnitBuyout: percentile(prices, 0.25),
      p75UnitBuyout: percentile(prices, 0.75),
      movingAverage: null as number | null,
      listingCount: prices.length,
    }
  })

  for (let i = 0; i < points.length; i += 1) {
    const window = points.slice(Math.max(0, i - 6), i + 1)
    const values = window
      .map((point) => point.medianUnitBuyout)
      .filter((value): value is number => value !== null)
    points[i]!.movingAverage =
      values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  }

  return points
}

function historyChangePct(history: { medianUnitBuyout: number | null }[]): number | null {
  const values = history
    .map((point) => point.medianUnitBuyout)
    .filter((value): value is number => value !== null)
  if (values.length < 2) {
    return null
  }
  const first = values[0]!
  const last = values[values.length - 1]!
  if (first === 0) {
    return null
  }
  return ((last - first) / first) * 100
}

function historyVolatility(history: { medianUnitBuyout: number | null }[]): number | null {
  const values = history
    .map((point) => point.medianUnitBuyout)
    .filter((value): value is number => value !== null)
  if (values.length < 2) {
    return null
  }
  const returns: number[] = []
  for (let i = 1; i < values.length; i += 1) {
    const prev = values[i - 1]!
    if (prev === 0) {
      continue
    }
    returns.push((values[i]! - prev) / prev)
  }
  if (returns.length === 0) {
    return null
  }
  const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length
  const variance =
    returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / returns.length
  return Math.sqrt(variance)
}

function outlookDirection(
  changePct: number | null,
  historyLength: number,
): MarketAnalyticsResult['outlook']['direction'] {
  if (changePct === null || historyLength < 3) {
    return 'uncertain'
  }
  if (changePct > 5) {
    return 'rising'
  }
  if (changePct < -5) {
    return 'falling'
  }
  return 'stable'
}

function priceInterpretation(
  changePct: number | null,
  historyLength: number,
  volatility: number | null,
): string {
  if (historyLength < 3 || changePct === null) {
    return 'Only a few historical observations are available, so a trend cannot yet be established.'
  }
  if (volatility !== null && volatility > 0.15) {
    return 'Prices are fluctuating significantly. The typical price may be less reliable than usual.'
  }
  if (changePct > 5) {
    return 'The typical asking price is rising compared with the start of the selected period.'
  }
  if (changePct < -5) {
    return 'The typical asking price is falling compared with the start of the selected period.'
  }
  return 'Prices have stayed within a relatively narrow range over the selected period.'
}

function outlookReasons(
  direction: MarketAnalyticsResult['outlook']['direction'],
  changePct: number | null,
  availableQuantity: number,
): string[] {
  const reasons: string[] = []
  if (direction === 'uncertain') {
    reasons.push('Not enough comparable observations for a reliable direction signal.')
    return reasons
  }
  if (changePct !== null) {
    reasons.push(`Typical asking price changed ${changePct.toFixed(1)}% over the period.`)
  }
  reasons.push(`Period includes ${availableQuantity} listed units with buyouts.`)
  return reasons
}

function buildPriceBuckets(
  unitPrices: { unitBuyout: number; item: AuctionItem }[],
): MarketAnalyticsResult['supply']['priceBuckets'] {
  if (unitPrices.length === 0) {
    return []
  }
  const min = unitPrices[0]!.unitBuyout
  const max = unitPrices[unitPrices.length - 1]!.unitBuyout
  const bucketCount = Math.min(12, Math.max(4, Math.ceil(Math.sqrt(unitPrices.length))))
  const width = max === min ? 1 : (max - min) / bucketCount
  const buckets = Array.from({ length: bucketCount }, (_, index) => ({
    minPrice: min + index * width,
    maxPrice: min + (index + 1) * width,
    quantity: 0,
    listingCount: 0,
  }))

  for (const entry of unitPrices) {
    let index = Math.floor((entry.unitBuyout - min) / width)
    if (index >= bucketCount) {
      index = bucketCount - 1
    }
    const bucket = buckets[index]!
    bucket.quantity += entry.item.fields.Count
    bucket.listingCount += 1
  }

  return buckets
}
