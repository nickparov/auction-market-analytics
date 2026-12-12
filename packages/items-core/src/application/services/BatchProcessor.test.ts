import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { BatchHistory } from '../../domain/BatchHistory.js'
import { BatchItem } from '../../domain/BatchItem.js'
import type { AuctionItemRepo } from '../ports/AuctionItemRepo.js'
import type { BatchClaimRepo } from '../ports/BatchClaimRepo.js'
import type { BatchHistoryRepo } from '../ports/BatchHistoryRepo.js'
import type { BatchItemRepo } from '../ports/BatchItemRepo.js'
import type { CatalogItemCache } from '../ports/CatalogItemCache.js'
import type { CatalogItemRepo } from '../ports/CatalogItemRepo.js'
import type { ObservationListCache } from '../ports/ObservationListCache.js'
import type { UnitOfWork } from '../ports/UnitOfWork.js'
import { BatchProcessor } from './BatchProcessor.js'

function createUow(): UnitOfWork {
  return {
    runInTransaction: async (work) => work(),
  }
}

function createCaches() {
  const catalogItemCache: CatalogItemCache = {
    getById: vi.fn(),
    setById: vi.fn(),
    getByNormalizedName: vi.fn(),
    setByNormalizedName: vi.fn(),
    getSearch: vi.fn(),
    setSearch: vi.fn(),
    invalidateItems: vi.fn(),
    invalidateAllSearches: vi.fn(async () => undefined),
  }
  const observationListCache: ObservationListCache = {
    getList: vi.fn(),
    setList: vi.fn(),
    invalidateCatalogIds: vi.fn(async () => undefined),
  }
  return { catalogItemCache, observationListCache }
}

function sampleRow(name: string, time: number) {
  return {
    Name: name,
    Price: 100,
    TimeLeft: 1,
    Time: time,
    Count: 1,
    MinimumBid: 1,
    MinimumIncrement: 1,
    Buyout: 100,
    CurrentBid: 50,
  }
}

describe('BatchProcessor', () => {
  it('runs flush writes inside uow.runInTransaction and invalidates Redis after commit', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'batch-processor-'))
    const stagedFilePath = join(dir, 'dump.json')
    await writeFile(stagedFilePath, JSON.stringify([sampleRow('Sword', 1)]))

    const batchId = 'batch-1'
    const order: string[] = []
    const uow: UnitOfWork = {
      runInTransaction: async (work) => {
        order.push('txn-start')
        const result = await work()
        order.push('txn-end')
        return result
      },
    }
    const { catalogItemCache, observationListCache } = createCaches()
    vi.mocked(catalogItemCache.invalidateAllSearches).mockImplementation(async () => {
      order.push('invalidate-catalog')
    })
    vi.mocked(observationListCache.invalidateCatalogIds).mockImplementation(async () => {
      order.push('invalidate-obs')
    })

    const batchHistoryRepo: BatchHistoryRepo = {
      create: vi.fn(),
      findById: vi.fn(
        async () => new BatchHistory(batchId, 'user-1', 'pending', 0, 0, 0, new Date()),
      ),
      findByIdempotencyKey: vi.fn(),
      findStagedFilePath: vi.fn(async () => stagedFilePath),
      listByUser: vi.fn(),
      updateProgress: vi.fn(
        async () => new BatchHistory(batchId, 'user-1', 'processing', 0, 0, 0, new Date()),
      ),
      delete: vi.fn(),
    }
    const batchClaimRepo: BatchClaimRepo = {
      reclaimStaleClaims: vi.fn(),
      claimUploadById: vi.fn(),
      claimDeleteById: vi.fn(),
      touchClaim: vi.fn(),
      releaseClaim: vi.fn(),
    }
    const batchItemRepo: BatchItemRepo = {
      upsertAssociation: vi.fn(),
      bulkUpsertAssociations: vi.fn(async () => {
        order.push('joins')
      }),
      listByBatchId: vi.fn(async () => []),
      deleteByBatchId: vi.fn(),
    }
    const catalogItemRepo: CatalogItemRepo = {
      findByIdentity: vi.fn(),
      create: vi.fn(),
      resolveIdentities: vi.fn(async () => {
        order.push('catalog')
        return new Map([['sword', 'catalog-1']])
      }),
      searchByNormalizedSubstring: vi.fn(),
      findRandom: vi.fn(),
      findById: vi.fn(),
      deleteIfUnused: vi.fn(),
      deleteUnused: vi.fn(),
    }
    const auctionItemRepo: AuctionItemRepo = {
      findByFingerprint: vi.fn(),
      create: vi.fn(),
      upsertByFingerprints: vi.fn(async (entries) => {
        order.push('auctions')
        return entries.map((entry) => ({
          fingerprint: entry.fingerprint,
          id: 'auction-1',
          wasNew: true,
        }))
      }),
      incrementReferenceCount: vi.fn(),
      decrementReferenceCount: vi.fn(),
      bulkDecrementReferenceCounts: vi.fn(),
      deleteIfUnreferenced: vi.fn(),
      deleteUnreferenced: vi.fn(),
      listByCatalogItem: vi.fn(),
      listFingerprintsByCatalogItem: vi.fn(),
      countByCatalogItem: vi.fn(),
    }

    const processor = new BatchProcessor(
      batchHistoryRepo,
      batchClaimRepo,
      batchItemRepo,
      catalogItemRepo,
      auctionItemRepo,
      uow,
      catalogItemCache,
      observationListCache,
    )

    await processor.processBatch(batchId)

    expect(order).toEqual([
      'txn-start',
      'catalog',
      'auctions',
      'joins',
      'txn-end',
      'invalidate-catalog',
      'invalidate-obs',
    ])
    expect(batchHistoryRepo.updateProgress).toHaveBeenCalledWith(
      batchId,
      expect.objectContaining({ status: 'completed' }),
    )
  })

  it('compensates committed joins when processing fails after a flush', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'batch-processor-'))
    const stagedFilePath = join(dir, 'dump.json')
    await writeFile(stagedFilePath, JSON.stringify([sampleRow('Sword', 1)]))

    const batchId = 'batch-fail'
    const { catalogItemCache, observationListCache } = createCaches()
    const associations = [new BatchItem(batchId, 'auction-1', 1, true)]

    const batchHistoryRepo: BatchHistoryRepo = {
      create: vi.fn(),
      findById: vi.fn(
        async () => new BatchHistory(batchId, 'user-1', 'pending', 0, 0, 0, new Date()),
      ),
      findByIdempotencyKey: vi.fn(),
      findStagedFilePath: vi.fn(async () => stagedFilePath),
      listByUser: vi.fn(),
      updateProgress: vi.fn(async (_id, update) => {
        if (update.status === 'completed') {
          throw new Error('persist completed failed')
        }
        return new BatchHistory(
          batchId,
          'user-1',
          update.status ?? 'processing',
          0,
          0,
          0,
          new Date(),
        )
      }),
      delete: vi.fn(),
    }
    const batchClaimRepo: BatchClaimRepo = {
      reclaimStaleClaims: vi.fn(),
      claimUploadById: vi.fn(),
      claimDeleteById: vi.fn(),
      touchClaim: vi.fn(),
      releaseClaim: vi.fn(),
    }
    const batchItemRepo: BatchItemRepo = {
      upsertAssociation: vi.fn(),
      bulkUpsertAssociations: vi.fn(),
      listByBatchId: vi.fn(async () => associations),
      deleteByBatchId: vi.fn(async () => 1),
    }
    const catalogItemRepo: CatalogItemRepo = {
      findByIdentity: vi.fn(),
      create: vi.fn(),
      resolveIdentities: vi.fn(async () => new Map([['sword', 'catalog-1']])),
      searchByNormalizedSubstring: vi.fn(),
      findRandom: vi.fn(),
      findById: vi.fn(),
      deleteIfUnused: vi.fn(),
      deleteUnused: vi.fn(async () => 1),
    }
    const auctionItemRepo: AuctionItemRepo = {
      findByFingerprint: vi.fn(),
      create: vi.fn(),
      upsertByFingerprints: vi.fn(async (entries) =>
        entries.map((entry) => ({
          fingerprint: entry.fingerprint,
          id: 'auction-1',
          wasNew: true,
        })),
      ),
      incrementReferenceCount: vi.fn(),
      decrementReferenceCount: vi.fn(),
      bulkDecrementReferenceCounts: vi.fn(async () => ['catalog-1']),
      deleteIfUnreferenced: vi.fn(),
      deleteUnreferenced: vi.fn(async () => 1),
      listByCatalogItem: vi.fn(),
      listFingerprintsByCatalogItem: vi.fn(),
      countByCatalogItem: vi.fn(),
    }

    const processor = new BatchProcessor(
      batchHistoryRepo,
      batchClaimRepo,
      batchItemRepo,
      catalogItemRepo,
      auctionItemRepo,
      createUow(),
      catalogItemCache,
      observationListCache,
    )

    await processor.processBatch(batchId)

    expect(auctionItemRepo.bulkDecrementReferenceCounts).toHaveBeenCalled()
    expect(auctionItemRepo.deleteUnreferenced).toHaveBeenCalled()
    expect(batchItemRepo.deleteByBatchId).toHaveBeenCalledWith(batchId)
    expect(catalogItemRepo.deleteUnused).toHaveBeenCalled()
    expect(observationListCache.invalidateCatalogIds).toHaveBeenCalledWith(['catalog-1'])
    expect(batchHistoryRepo.updateProgress).toHaveBeenCalledWith(
      batchId,
      expect.objectContaining({ status: 'failed', processedItems: 0, newItems: 0 }),
    )
  })
})
