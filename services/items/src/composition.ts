import { mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { createItemsRoutes } from './infrastructure/http/createItemsRoutes.js'
import {
  CachingAnalyticsReportRepo,
  CachingAuctionItemRepo,
  CachingCatalogItemRepo,
  connectMongo,
  connectRedis,
  MongoAnalyticsReportRepo,
  MongoAuctionItemRepo,
  MongoBatchClaimRepo,
  MongoBatchHistoryRepo,
  MongoCatalogItemRepo,
  RedisAnalyticsReportCache,
  RedisCatalogItemCache,
  RedisObservationListCache,
} from '@auction-market/items-core'
import { SocketBatchStatusPublisher } from './infrastructure/sockets/SocketBatchStatusPublisher.js'
import { SocketAnalyticsReportPublisher } from './infrastructure/sockets/SocketAnalyticsReportPublisher.js'
import {
  GenerateAnalyticsReportUseCase,
  GetAnalyticsReportUseCase,
  LookupAnalyticsReportUseCase,
} from './application/useCases/analyticsReports/index.js'
import { DeleteBatchUseCase } from './application/useCases/deleteBatch/index.js'
import { GetBatchUseCase } from './application/useCases/getBatch/index.js'
import { ListBatchesUseCase } from './application/useCases/listBatches/index.js'
import { ListObservationsUseCase } from './application/useCases/listObservations/index.js'
import { GetRandomItemUseCase } from './application/useCases/getRandomItem/index.js'
import { SearchItemsUseCase } from './application/useCases/searchItems/index.js'
import { UploadBatchUseCase } from './application/useCases/uploadBatch/index.js'
import {
  AccessTokenVerifier,
  AuthCookieWriter,
  AuthRefreshClient,
  createRequireAuth,
} from '@auction-market/auth-tools'
import type { ItemsConfig } from './infrastructure/config/loadConfig.js'
import { createApp } from './infrastructure/createApp.js'
import { createRabbitPublisher } from './infrastructure/rabbit/createRabbitPublisher.js'
import { AnalyticsReportStatusWatcher } from './infrastructure/sockets/AnalyticsReportStatusWatcher.js'
import { BatchStatusWatcher } from './infrastructure/sockets/BatchStatusWatcher.js'
import { createItemsSocketServer } from './infrastructure/sockets/createItemsSocketServer.js'

export type ItemsApp = {
  httpServer: ReturnType<typeof createServer>
  startWatcher: () => void
  stop: () => Promise<void>
}

// Composition root: Mongo + Rabbit + use cases + HTTP/socket wiring for the items BC.
export async function composeItemsApp(config: ItemsConfig): Promise<ItemsApp> {
  await connectMongo(config.mongoUrl, config.mongoDbName)
  const redis = await connectRedis(config.redisUrl)
  mkdirSync(config.uploadDir, { recursive: true })

  const accessTokenVerifier = await AccessTokenVerifier.create(config.jwt)
  const authRefreshClient = new AuthRefreshClient({
    authBaseUrl: config.auth.baseUrl,
    internalServiceSecret: config.auth.internalServiceSecret,
  })
  const authCookieWriter = new AuthCookieWriter(config.cookies)
  const requireAuth = createRequireAuth({
    verifier: accessTokenVerifier,
    refreshClient: authRefreshClient,
    cookieWriter: authCookieWriter,
  })
  const jobQueue = await createRabbitPublisher(config.rabbitUrl)

  const catalogItemRepo = new CachingCatalogItemRepo(
    new MongoCatalogItemRepo(),
    new RedisCatalogItemCache(redis),
  )
  const observationListCache = new RedisObservationListCache(redis)
  const auctionItemRepo = new CachingAuctionItemRepo(
    new MongoAuctionItemRepo(),
    observationListCache,
  )
  const batchHistoryRepo = new MongoBatchHistoryRepo()
  const batchClaimRepo = new MongoBatchClaimRepo()
  const analyticsReportRepo = new CachingAnalyticsReportRepo(
    new MongoAnalyticsReportRepo(),
    new RedisAnalyticsReportCache(redis),
  )

  const uploadBatch = new UploadBatchUseCase(batchHistoryRepo, jobQueue)
  const listBatches = new ListBatchesUseCase(batchHistoryRepo)
  const getBatch = new GetBatchUseCase(batchHistoryRepo)
  const deleteBatch = new DeleteBatchUseCase(batchHistoryRepo, batchClaimRepo, jobQueue)
  const searchItems = new SearchItemsUseCase(catalogItemRepo)
  const getRandomItem = new GetRandomItemUseCase(catalogItemRepo)
  const listObservations = new ListObservationsUseCase(catalogItemRepo, auctionItemRepo)
  const lookupAnalyticsReport = new LookupAnalyticsReportUseCase(
    analyticsReportRepo,
    auctionItemRepo,
  )
  const generateAnalyticsReport = new GenerateAnalyticsReportUseCase(
    analyticsReportRepo,
    auctionItemRepo,
    jobQueue,
  )
  const getAnalyticsReport = new GetAnalyticsReportUseCase(analyticsReportRepo)

  const itemsRouter = createItemsRoutes(
    {
      uploadBatch,
      listBatches,
      getBatch,
      deleteBatch,
      searchItems,
      getRandomItem,
      listObservations,
      lookupAnalyticsReport,
      generateAnalyticsReport,
      getAnalyticsReport,
    },
    {
      requireAuth,
      uploadDir: config.uploadDir,
      maxUploadBytes: config.maxUploadBytes,
    },
  )

  const app = createApp({
    trustProxy: config.trustProxy,
    itemsRouter,
  })

  const httpServer = createServer(app)
  const io = createItemsSocketServer(httpServer, {
    socketPath: config.socketPath,
    verifier: accessTokenVerifier,
    refreshClient: authRefreshClient,
    cookieWriter: authCookieWriter,
  })
  const batchPublisher = new SocketBatchStatusPublisher(io)
  const analyticsPublisher = new SocketAnalyticsReportPublisher(io)
  const batchWatcher = new BatchStatusWatcher(batchPublisher)
  const analyticsWatcher = new AnalyticsReportStatusWatcher(analyticsPublisher)

  return {
    httpServer,
    startWatcher: () => {
      batchWatcher.start()
      analyticsWatcher.start()
    },
    stop: async () => {
      await batchWatcher.stop()
      await analyticsWatcher.stop()
      await jobQueue.close()
      await redis.quit()
      await new Promise<void>((resolve) => {
        io.close(() => resolve())
      })
    },
  }
}
