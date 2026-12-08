import type { AnalyticsReport } from '../../domain/items/AnalyticsReport'
import type { AuctionObservation } from '../../domain/items/AuctionObservation'
import type { BatchListResponse } from '../../domain/items/BatchRecord'
import type { CatalogItem } from '../../domain/items/CatalogItem'
import { apiFetch, notifyUnauthorized, recoverFromUnauthorized } from '../http/apiFetch'
import { UnauthorizedError } from '../http/UnauthorizedError'
import type { AnalyticsPeriodInput, ItemsRepository, ListObservationsInput } from './ItemsRepository'

export function createItemsApiRepository(): ItemsRepository {
  return {
    async searchItems(query: string, limit = 20): Promise<CatalogItem[]> {
      const response = await apiFetch('/v1/items/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit }),
      })
      if (!response.ok) {
        throw new Error(`Search failed (${response.status})`)
      }
      const body = (await response.json()) as { items: CatalogItem[] }
      return body.items
    },

    async getRandomItem(): Promise<CatalogItem | null> {
      const response = await apiFetch('/v1/items/random')
      if (!response.ok) {
        throw new Error(`Failed to load a sample item (${response.status})`)
      }
      const body = (await response.json()) as { item: CatalogItem | null }
      return body.item
    },

    async listObservations(
      input: ListObservationsInput,
    ): Promise<{ items: AuctionObservation[]; hasMore: boolean }> {
      const params = new URLSearchParams()
      params.set('offset', String(input.offset ?? 0))
      params.set('limit', String(input.limit ?? 10))
      if (input.from) params.set('from', input.from)
      if (input.to) params.set('to', input.to)

      const response = await apiFetch(`/v1/items/${input.catalogItemId}?${params}`)
      if (!response.ok) {
        throw new Error(`Failed to load observations (${response.status})`)
      }
      const body = (await response.json()) as {
        items: AuctionObservation[]
        pagination: { hasMore: boolean }
      }
      return { items: body.items, hasMore: body.pagination.hasMore }
    },

    async listBatches(offset: number, limit: number): Promise<BatchListResponse> {
      const response = await apiFetch(`/v1/item-batches?offset=${offset}&limit=${limit}`)
      if (!response.ok) {
        throw new Error(`Failed to load batches (${response.status})`)
      }
      return (await response.json()) as BatchListResponse
    },

    async uploadBatch(
      file: File,
      onProgress?: (percent: number) => void,
    ): Promise<{ batchId: string }> {
      const idempotencyKey = crypto.randomUUID()
      return postBatchUpload(file, idempotencyKey, onProgress, true)
    },

    async deleteBatch(batchId: string): Promise<void> {
      const response = await apiFetch(`/v1/item-batches/${batchId}`, {
        method: 'DELETE',
      })
      if (!response.ok && response.status !== 202 && response.status !== 204) {
        throw new Error(`Delete failed (${response.status})`)
      }
    },

    async lookupAnalyticsReport(input: AnalyticsPeriodInput): Promise<AnalyticsReport | null> {
      const params = new URLSearchParams({
        catalogItemId: input.catalogItemId,
        from: input.from,
        to: input.to,
      })
      const response = await apiFetch(`/v1/analytics-reports?${params}`)
      if (!response.ok) {
        throw new Error(`Failed to lookup analytics report (${response.status})`)
      }
      const body = (await response.json()) as { report: AnalyticsReport | null }
      return body.report
    },

    async generateAnalyticsReport(input: AnalyticsPeriodInput): Promise<AnalyticsReport> {
      const response = await apiFetch('/v1/analytics-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (!response.ok && response.status !== 202) {
        throw new Error(`Failed to generate analytics report (${response.status})`)
      }
      return (await response.json()) as AnalyticsReport
    },

    async getAnalyticsReport(analyticsReportId: string): Promise<AnalyticsReport> {
      const response = await apiFetch(`/v1/analytics-reports/${analyticsReportId}`)
      if (!response.ok) {
        throw new Error(`Failed to load analytics report (${response.status})`)
      }
      return (await response.json()) as AnalyticsReport
    },
  }
}

function postBatchUpload(
  file: File,
  idempotencyKey: string,
  onProgress: ((percent: number) => void) | undefined,
  allowRetryAfterRefresh: boolean,
): Promise<{ batchId: string }> {
  return new Promise((resolve, reject) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('idempotencyKey', idempotencyKey)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/v1/item-batches')
    xhr.withCredentials = true
    xhr.setRequestHeader('Idempotency-Key', idempotencyKey)

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }

    xhr.onload = () => {
      if (xhr.status === 202) {
        resolve(JSON.parse(xhr.responseText) as { batchId: string })
        return
      }

      if (xhr.status === 401 && allowRetryAfterRefresh) {
        void recoverFromUnauthorized().then((recovered) => {
          if (!recovered) {
            reject(new UnauthorizedError())
            return
          }
          void postBatchUpload(file, idempotencyKey, onProgress, false).then(resolve, reject)
        })
        return
      }

      if (xhr.status === 401) {
        notifyUnauthorized()
        reject(new UnauthorizedError())
        return
      }

      reject(new Error(`Upload failed (${xhr.status})`))
    }
    xhr.onerror = () => reject(new Error('Upload failed'))
    xhr.send(formData)
  })
}
