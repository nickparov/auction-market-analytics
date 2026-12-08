import { useCallback, useEffect, useState } from 'react'
import { useItemsRepository } from '../../../../application/items/ItemsRepositoryProvider'
import { clampPage, offsetForPage } from '../../../../application/pagination/batchPagination'
import type { BatchRecord } from '../../../../domain/items/BatchRecord'
import { useItemsRealtime, type BatchStatusUpdate } from './useItemsRealtime'

const PAGE_SIZE = 10

export function useBatchHistory() {
  const itemsRepository = useItemsRepository()
  const [page, setPage] = useState(1)
  const [batches, setBatches] = useState<BatchRecord[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadPage = useCallback(
    async (nextPage: number) => {
      setLoading(true)
      setError(null)
      try {
        const offset = offsetForPage(nextPage, PAGE_SIZE)
        const response = await itemsRepository.listBatches(offset, PAGE_SIZE)
        setBatches(response.batches)
        setTotalPages(response.pagination.totalPages)
        const nextSafePage = clampPage(nextPage, response.pagination.totalPages)
        if (nextSafePage !== nextPage) {
          setPage(nextSafePage)
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load batches')
      } finally {
        setLoading(false)
      }
    },
    [itemsRepository],
  )

  useEffect(() => {
    void loadPage(page)
  }, [page, loadPage])

  const handleBatchStatusUpdate = useCallback((update: BatchStatusUpdate) => {
    setBatches((current) => {
      if (update.status === 'deleted') {
        return current.filter((batch) => batch.id !== update.batchId)
      }
      return current.map((batch) =>
        batch.id === update.batchId
          ? {
              ...batch,
              status: update.status,
              processedItems: update.processedItems,
              totalItems: update.totalItems,
              newItems: update.newItems,
            }
          : batch,
      )
    })
  }, [])

  useItemsRealtime(handleBatchStatusUpdate)

  async function deleteBatch(batchId: string) {
    if (!window.confirm('Delete this batch and unreferenced observations?')) {
      return
    }
    try {
      await itemsRepository.deleteBatch(batchId)
      // Async worker delete: show deleting until the socket remove/refetch lands.
      setBatches((current) =>
        current.map((batch) =>
          batch.id === batchId ? { ...batch, status: 'deleting' } : batch,
        ),
      )
      window.setTimeout(() => {
        void loadPage(page)
      }, 3000)
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Delete failed')
    }
  }

  async function refreshAfterUpload() {
    setPage(1)
    await loadPage(1)
  }

  return {
    page,
    setPage,
    batches,
    totalPages,
    loading,
    error,
    deleteBatch,
    refreshAfterUpload,
  }
}
