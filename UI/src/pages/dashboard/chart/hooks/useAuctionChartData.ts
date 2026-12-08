import { useEffect, useRef, useState } from 'react'
import type { Dayjs } from 'dayjs'
import { useItemsRepository } from '../../../../application/items/ItemsRepositoryProvider'
import { fetchAllPages } from '../../../../application/pagination/fetchAllPages'
import type { AuctionObservation } from '../../../../domain/items/AuctionObservation'
import type { CatalogItem } from '../../../../domain/items/CatalogItem'
import type { NumericAuctionField } from '../../../../domain/items/numericAuctionFields'

export function useAuctionChartData() {
  const itemsRepository = useItemsRepository()
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null)
  const [isWelcomeSample, setIsWelcomeSample] = useState(false)
  const [yField, setYField] = useState<NumericAuctionField>('Price')
  const [from, setFrom] = useState<Dayjs | null>(null)
  const [to, setTo] = useState<Dayjs | null>(null)
  const [allDates, setAllDates] = useState(true)
  const [observations, setObservations] = useState<AuctionObservation[]>([])
  const [loading, setLoading] = useState(false)
  const [randomLoading, setRandomLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progressLabel, setProgressLabel] = useState<string | null>(null)
  const [emptyCatalogHint, setEmptyCatalogHint] = useState(false)
  const cancelRef = useRef(false)
  const randomRequestIdRef = useRef(0)

  // Pick a random catalog item and reset the chart to full history for that sample.
  async function loadRandomItem() {
    const requestId = ++randomRequestIdRef.current
    setRandomLoading(true)
    setError(null)

    try {
      const item = await itemsRepository.getRandomItem()
      if (requestId !== randomRequestIdRef.current) {
        return
      }

      if (!item) {
        cancelRef.current = true
        setEmptyCatalogHint(true)
        setIsWelcomeSample(false)
        setSelectedItem(null)
        setObservations([])
        return
      }

      cancelRef.current = true
      setEmptyCatalogHint(false)
      setIsWelcomeSample(true)
      setAllDates(true)
      setFrom(null)
      setTo(null)
      setSelectedItem(item)
    } catch {
      if (requestId !== randomRequestIdRef.current) {
        return
      }
      cancelRef.current = true
      setEmptyCatalogHint(true)
      setIsWelcomeSample(false)
      setSelectedItem(null)
      setObservations([])
    } finally {
      if (requestId === randomRequestIdRef.current) {
        setRandomLoading(false)
      }
    }
  }

  // Welcome sample on mount (Strict Mode remount invalidates via request id bump).
  useEffect(() => {
    void loadRandomItem()
    return () => {
      randomRequestIdRef.current += 1
    }
    // Intentionally only when the repository identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsRepository])

  useEffect(() => {
    cancelRef.current = false

    if (!selectedItem) {
      setObservations([])
      setProgressLabel(null)
      return
    }

    async function load() {
      setLoading(true)
      setError(null)
      setObservations([])

      try {
        await fetchAllPages(
          (offset) =>
            itemsRepository.listObservations({
              catalogItemId: selectedItem!.id,
              offset,
              limit: 100,
              from: allDates ? undefined : from?.toISOString(),
              to: allDates ? undefined : to?.toISOString(),
            }),
          {
            pageSize: 100,
            isCancelled: () => cancelRef.current,
            onPage: (items) => {
              setProgressLabel(`Loading observations… ${items.length}`)
              setObservations(items)
            },
          },
        )
        if (!cancelRef.current) {
          setProgressLabel(null)
        }
      } catch (loadError) {
        if (!cancelRef.current) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load chart data')
        }
      } finally {
        if (!cancelRef.current) {
          setLoading(false)
        }
      }
    }

    void load()

    return () => {
      cancelRef.current = true
    }
  }, [selectedItem, from, to, allDates, itemsRepository])

  function selectItem(item: CatalogItem | null) {
    cancelRef.current = true
    setIsWelcomeSample(false)
    setEmptyCatalogHint(false)
    setSelectedItem(item)
  }

  function setFromDate(value: Dayjs | null) {
    setAllDates(false)
    setFrom(value)
  }

  function setToDate(value: Dayjs | null) {
    setAllDates(false)
    setTo(value)
  }

  function enableAllDates() {
    setFrom(null)
    setTo(null)
    setAllDates(true)
  }

  return {
    selectedItem,
    selectItem,
    loadRandomItem,
    randomLoading,
    isWelcomeSample,
    emptyCatalogHint,
    yField,
    setYField,
    from,
    to,
    setFromDate,
    setToDate,
    allDates,
    enableAllDates,
    observations,
    loading,
    error,
    progressLabel,
  }
}
