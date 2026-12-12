import { useEffect, useRef, useState } from 'react'
import type { Dayjs } from 'dayjs'
import { useItemsRepository } from '../../../../application/items/ItemsRepositoryProvider'
import type { AnalyticsReport } from '../../../../domain/items/AnalyticsReport'
import type { CatalogItem } from '../../../../domain/items/CatalogItem'
import { useAnalyticsReportRealtime } from './useAnalyticsReportRealtime'

const ALL_DATES_FROM_ISO = new Date(0).toISOString()
const ALL_DATES_TO_ISO = '9999-12-31T23:59:59.999Z'

function periodBounds(
  from: Dayjs | null,
  to: Dayjs | null,
  allDates: boolean,
): { fromIso: string; toIso: string } | null {
  // Stable bounds so shared room + report cache keys do not change every render.
  if (allDates) {
    return {
      fromIso: ALL_DATES_FROM_ISO,
      toIso: ALL_DATES_TO_ISO,
    }
  }
  if (!from || !to) {
    return null
  }
  return { fromIso: from.toISOString(), toIso: to.toISOString() }
}

export function useMarketAnalytics(input: {
  selectedItem: CatalogItem | null
  from: Dayjs | null
  to: Dayjs | null
  allDates: boolean
}) {
  const itemsRepository = useItemsRepository()
  const [report, setReport] = useState<AnalyticsReport | null>(null)
  const [loading, setLoading] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const period = periodBounds(input.from, input.to, input.allDates)
  const catalogItemId = input.selectedItem?.id ?? null
  const requestIdRef = useRef(0)

  useAnalyticsReportRealtime({
    catalogItemId,
    fromIso: period?.fromIso ?? null,
    toIso: period?.toIso ?? null,
    onReportUpdate: (next) => {
      console.log('[useMarketAnalytics] report', next)
      setReport((current) => {
        if (!current) {
          return next
        }
        if (current.analyticsReportId === next.analyticsReportId) {
          return next
        }
        if (
          current.catalogItemId === next.catalogItemId &&
          current.from === next.from &&
          current.to === next.to
        ) {
          return next
        }
        return current
      })
      if (next.status === 'completed' || next.status === 'failed') {
        setRunning(false)
      }
    },
  })

  useEffect(() => {
    if (!catalogItemId || !period) {
      setReport(null)
      setError(null)
      return
    }

    const requestId = ++requestIdRef.current
    const lookupInput = {
      catalogItemId,
      from: period.fromIso,
      to: period.toIso,
    }
    setLoading(true)
    setError(null)

    void itemsRepository
      .lookupAnalyticsReport(lookupInput)
      .then((found) => {
        if (requestId !== requestIdRef.current) {
          return
        }
        if (found?.stale) {
          setReport(null)
          return
        }
        if (found) {
          console.log('[useMarketAnalytics] report', found)
        }
        setReport(found)
      })
      .catch((err: unknown) => {
        if (requestId !== requestIdRef.current) {
          return
        }
        const message = err instanceof Error ? err.message : 'Failed to load analytics'
        setError(message)
        setReport(null)
      })
      .finally(() => {
        if (requestId === requestIdRef.current) {
          setLoading(false)
        }
      })
  }, [catalogItemId, period?.fromIso, period?.toIso, itemsRepository])

  async function runAnalytics() {
    if (!catalogItemId || !period) {
      return
    }
    const generateInput = {
      catalogItemId,
      from: period.fromIso,
      to: period.toIso,
    }
    setRunning(true)
    setError(null)
    try {
      const next = await itemsRepository.generateAnalyticsReport(generateInput)
      console.log('[useMarketAnalytics] report', next)
      setReport(next)
      if (next.status === 'completed' || next.status === 'failed') {
        setRunning(false)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate analytics'
      setRunning(false)
      setError(message)
    }
  }

  return {
    report,
    loading,
    running,
    error,
    canRun: Boolean(catalogItemId && period),
    runAnalytics,
  }
}
