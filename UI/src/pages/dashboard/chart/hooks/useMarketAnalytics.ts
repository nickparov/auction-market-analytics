import { useEffect, useRef, useState } from 'react'
import type { Dayjs } from 'dayjs'
import { useItemsRepository } from '../../../../application/items/ItemsRepositoryProvider'
import type { AnalyticsReport } from '../../../../domain/items/AnalyticsReport'
import type { CatalogItem } from '../../../../domain/items/CatalogItem'
import { useAnalyticsReportRealtime } from './useAnalyticsReportRealtime'

const ALL_DATES_FROM_ISO = new Date(0).toISOString()
const ALL_DATES_TO_ISO = '9999-12-31T23:59:59.999Z'
const LOG_PREFIX = '[useMarketAnalytics]'

function log(...args: unknown[]) {
  console.log(LOG_PREFIX, ...args)
}

function logWarn(...args: unknown[]) {
  console.warn(LOG_PREFIX, ...args)
}

function logError(...args: unknown[]) {
  console.error(LOG_PREFIX, ...args)
}

function summarizeReport(report: AnalyticsReport | null | undefined) {
  if (!report) {
    return null
  }
  return {
    analyticsReportId: report.analyticsReportId,
    catalogItemId: report.catalogItemId,
    from: report.from,
    to: report.to,
    status: report.status,
    observationsHash: report.observationsHash,
    observationCount: report.observationCount,
    stale: report.stale ?? false,
    hasResult: Boolean(report.result),
    error: report.error ?? null,
    computedAt: report.computedAt ?? null,
  }
}

function periodBounds(
  from: Dayjs | null,
  to: Dayjs | null,
  allDates: boolean,
): { fromIso: string; toIso: string } | null {
  // Stable bounds so shared room + report cache keys do not change every render.
  if (allDates) {
    log('periodBounds: using ALL_DATES sentinel', {
      fromIso: ALL_DATES_FROM_ISO,
      toIso: ALL_DATES_TO_ISO,
    })
    return {
      fromIso: ALL_DATES_FROM_ISO,
      toIso: ALL_DATES_TO_ISO,
    }
  }
  if (!from || !to) {
    log('periodBounds: incomplete range', {
      hasFrom: Boolean(from),
      hasTo: Boolean(to),
      from: from?.toISOString() ?? null,
      to: to?.toISOString() ?? null,
    })
    return null
  }
  const bounds = { fromIso: from.toISOString(), toIso: to.toISOString() }
  log('periodBounds: custom range', bounds)
  return bounds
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

  log('render state', {
    selectedItem: input.selectedItem
      ? { id: input.selectedItem.id, name: input.selectedItem.name }
      : null,
    allDates: input.allDates,
    catalogItemId,
    period,
    loading,
    running,
    error,
    report: summarizeReport(report),
    canRun: Boolean(catalogItemId && period),
  })

  useAnalyticsReportRealtime({
    catalogItemId,
    fromIso: period?.fromIso ?? null,
    toIso: period?.toIso ?? null,
    onReportUpdate: (next) => {
      log('socket analytics-report-status-update received', summarizeReport(next))
      setReport((current) => {
        if (!current) {
          log('socket merge: no local report → insert', summarizeReport(next))
          return next
        }
        if (current.analyticsReportId === next.analyticsReportId) {
          log('socket merge: same analyticsReportId → replace', {
            before: summarizeReport(current),
            after: summarizeReport(next),
          })
          return next
        }
        if (
          current.catalogItemId === next.catalogItemId &&
          current.from === next.from &&
          current.to === next.to
        ) {
          log('socket merge: same period key → replace', {
            before: summarizeReport(current),
            after: summarizeReport(next),
          })
          return next
        }
        logWarn('socket merge: ignored update (period/id mismatch)', {
          current: summarizeReport(current),
          next: summarizeReport(next),
        })
        return current
      })
      if (next.status === 'completed' || next.status === 'failed') {
        log('socket terminal status → running=false', { status: next.status })
        setRunning(false)
      }
    },
  })

  useEffect(() => {
    if (!catalogItemId || !period) {
      log('lookup skipped: missing catalogItemId or period', {
        catalogItemId,
        period,
      })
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
    log('lookup start', { requestId, ...lookupInput })
    setLoading(true)
    setError(null)

    void itemsRepository
      .lookupAnalyticsReport(lookupInput)
      .then((found) => {
        if (requestId !== requestIdRef.current) {
          logWarn('lookup stale response ignored', {
            requestId,
            latestRequestId: requestIdRef.current,
            found: summarizeReport(found),
          })
          return
        }
        if (found?.stale) {
          logWarn('lookup returned stale report → clear local state', summarizeReport(found))
          setReport(null)
          return
        }
        log('lookup success', summarizeReport(found))
        setReport(found)
      })
      .catch((err: unknown) => {
        if (requestId !== requestIdRef.current) {
          logWarn('lookup error for stale request ignored', {
            requestId,
            latestRequestId: requestIdRef.current,
            err,
          })
          return
        }
        const message = err instanceof Error ? err.message : 'Failed to load analytics'
        logError('lookup failed', { requestId, message, err })
        setError(message)
        setReport(null)
      })
      .finally(() => {
        if (requestId === requestIdRef.current) {
          log('lookup finished → loading=false', { requestId })
          setLoading(false)
        } else {
          log('lookup finally skipped (stale request)', { requestId })
        }
      })
  }, [catalogItemId, period?.fromIso, period?.toIso, itemsRepository])

  async function runAnalytics() {
    if (!catalogItemId || !period) {
      logWarn('runAnalytics aborted: missing catalogItemId or period', {
        catalogItemId,
        period,
      })
      return
    }
    const generateInput = {
      catalogItemId,
      from: period.fromIso,
      to: period.toIso,
    }
    log('runAnalytics start', generateInput)
    setRunning(true)
    setError(null)
    try {
      const next = await itemsRepository.generateAnalyticsReport(generateInput)
      log('runAnalytics response', summarizeReport(next))
      setReport(next)
      if (next.status === 'completed' || next.status === 'failed') {
        log('runAnalytics terminal status → running=false', {
          status: next.status,
          error: next.error ?? null,
        })
        setRunning(false)
      } else {
        log('runAnalytics in-flight; waiting for socket updates', {
          status: next.status,
        })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate analytics'
      logError('runAnalytics failed', { message, err })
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
