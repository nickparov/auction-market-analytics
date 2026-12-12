import {
  AnalyticsReportProcessor,
  BatchProcessor,
  CachingAnalyticsReportRepo,
  CachingAuctionItemRepo,
  CachingCatalogItemRepo,
  connectMongo,
  connectRedis,
  MongoAnalyticsReportRepo,
  MongoAuctionItemRepo,
  MongoBatchClaimRepo,
  MongoBatchHistoryRepo,
  MongoBatchItemRepo,
  MongoCatalogItemRepo,
  MongoUnitOfWork,
  RedisAnalyticsReportCache,
  RedisCatalogItemCache,
  RedisObservationListCache,
} from '@auction-market/items-core'
import type { ItemsWorkerConfig } from './infrastructure/config/loadWorkerConfig.js'
import { createQueueConsumers } from './infrastructure/rabbit/createQueueConsumers.js'

export type ItemsWorker = {
  start: () => Promise<void>
  stop: () => Promise<void>
}

// Composition root: wire repos + Rabbit consumers for batch and analytics jobs.
export async function composeItemsWorker(config: ItemsWorkerConfig): Promise<ItemsWorker> {
  await connectMongo(config.mongoUrl, config.mongoDbName)
  const redis = await connectRedis(config.redisUrl)

  const catalogItemCache = new RedisCatalogItemCache(redis)
  const catalogItemRepo = new CachingCatalogItemRepo(
    new MongoCatalogItemRepo(),
    catalogItemCache,
  )
  const observationListCache = new RedisObservationListCache(redis)
  const auctionItemRepo = new CachingAuctionItemRepo(
    new MongoAuctionItemRepo(),
    observationListCache,
  )
  const batchHistoryRepo = new MongoBatchHistoryRepo()
  const batchClaimRepo = new MongoBatchClaimRepo()
  const batchItemRepo = new MongoBatchItemRepo()
  const uow = new MongoUnitOfWork()
  const analyticsReportRepo = new CachingAnalyticsReportRepo(
    new MongoAnalyticsReportRepo(),
    new RedisAnalyticsReportCache(redis),
  )

  const batchProcessor = new BatchProcessor(
    batchHistoryRepo,
    batchClaimRepo,
    batchItemRepo,
    catalogItemRepo,
    auctionItemRepo,
    uow,
    catalogItemCache,
    observationListCache,
  )
  const analyticsReportProcessor = new AnalyticsReportProcessor(
    analyticsReportRepo,
    auctionItemRepo,
  )

  const consumers = await createQueueConsumers({
    rabbitUrl: config.rabbitUrl,
    workerId: config.workerId,
    leaseTtlMs: config.leaseTtlMs,
    batchClaimRepo,
    batchProcessor,
    analyticsReportRepo,
    analyticsReportProcessor,
  })

  return {
    start: () => consumers.start(),
    stop: async () => {
      await consumers.stop()
      await redis.quit()
    },
  }
}
