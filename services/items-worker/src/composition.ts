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
import {
  createMetricsServer,
  createServiceMetrics,
} from '@auction-market/metrics'
import type { ItemsWorkerConfig } from './infrastructure/config/loadWorkerConfig.js'
import { createQueueConsumers } from './infrastructure/rabbit/createQueueConsumers.js'

const SERVICE_NAME = 'items-worker'

export type ItemsWorker = {
  start: () => Promise<void>
  stop: () => Promise<void>
}

// Composition root: wire repos + Rabbit consumers for batch and analytics jobs.
export async function composeItemsWorker(config: ItemsWorkerConfig): Promise<ItemsWorker> {
  await connectMongo(config.mongoUrl, config.mongoDbName)
  const redis = await connectRedis(config.redisUrl)

  const metrics = createServiceMetrics(SERVICE_NAME)
  const metricsServer = createMetricsServer(metrics, config.metricsPort)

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
    metrics,
    serviceName: SERVICE_NAME,
  })

  return {
    start: async () => {
      await metricsServer.start()
      console.log(`Items worker metrics on :${config.metricsPort}/metrics`)
      await consumers.start()
    },
    stop: async () => {
      await consumers.stop()
      await metricsServer.stop()
      await redis.quit()
    },
  }
}
