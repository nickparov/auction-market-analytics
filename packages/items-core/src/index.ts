// Public surface for items API and items-worker composition roots.

export { AuctionItem, NUMERIC_AUCTION_FIELDS } from './domain/AuctionItem.js'
export type { AuctionItemFields } from './domain/AuctionItem.js'
export { AnalyticsReport } from './domain/AnalyticsReport.js'
export type {
  AnalyticsReportStatus,
  Direction,
  MarketAnalyticsResult,
  PricePoint,
  SupplyCondition,
} from './domain/AnalyticsReport.js'
export { BatchHistory } from './domain/BatchHistory.js'
export type { BatchStatus } from './domain/BatchHistory.js'
export { BatchItem } from './domain/BatchItem.js'
export { CatalogItem } from './domain/CatalogItem.js'

export type {
  AuctionItemRepo,
  AuctionUpsertEntry,
  AuctionUpsertResult,
  ObservationQuery,
  ReferenceCountDelta,
} from './application/ports/AuctionItemRepo.js'
export type { AnalyticsReportRepo, AnalyticsPeriodQuery } from './application/ports/AnalyticsReportRepo.js'
export type {
  BatchHistoryRepo,
  BatchListQuery,
  BatchListResult,
  BatchProgressUpdate,
  CreateBatchInput,
} from './application/ports/BatchHistoryRepo.js'
export type { BatchClaimRepo, ClaimedBatch } from './application/ports/BatchClaimRepo.js'
export type { BatchItemRepo } from './application/ports/BatchItemRepo.js'
export type { CatalogIdentity, CatalogItemRepo } from './application/ports/CatalogItemRepo.js'
export { catalogIdentityKey } from './application/ports/CatalogItemRepo.js'
export type { ObservationListCache } from './application/ports/ObservationListCache.js'
export type { CatalogItemCache } from './application/ports/CatalogItemCache.js'
export type { AnalyticsReportCache } from './application/ports/AnalyticsReportCache.js'
export type { UnitOfWork } from './application/ports/UnitOfWork.js'

export { AnalyticsReportProcessor } from './application/services/AnalyticsReportProcessor.js'
export { BatchProcessor } from './application/services/BatchProcessor.js'
export { computeMarketAnalytics } from './application/services/computeMarketAnalytics.js'
export { computeObservationsHash } from './application/services/observationsHash.js'
export { parseAuctionItemFields } from './application/services/AuctionItemValidator.js'
export { computeAuctionFingerprint } from './application/services/FingerprintService.js'
export { normalizeItemName } from './application/services/NameNormalizer.js'

export { MongoAnalyticsReportRepo } from './infrastructure/persistence/MongoAnalyticsReportRepo.js'
export { MongoAuctionItemRepo } from './infrastructure/persistence/MongoAuctionItemRepo.js'
export { MongoBatchClaimRepo } from './infrastructure/persistence/MongoBatchClaimRepo.js'
export { MongoBatchHistoryRepo } from './infrastructure/persistence/MongoBatchHistoryRepo.js'
export { MongoBatchItemRepo } from './infrastructure/persistence/MongoBatchItemRepo.js'
export { MongoCatalogItemRepo } from './infrastructure/persistence/MongoCatalogItemRepo.js'

export { CachingAuctionItemRepo } from './infrastructure/cache/CachingAuctionItemRepo.js'
export { CachingCatalogItemRepo } from './infrastructure/cache/CachingCatalogItemRepo.js'
export { CachingAnalyticsReportRepo } from './infrastructure/cache/CachingAnalyticsReportRepo.js'
export { RedisObservationListCache } from './infrastructure/cache/RedisObservationListCache.js'
export { RedisCatalogItemCache } from './infrastructure/cache/RedisCatalogItemCache.js'
export { RedisAnalyticsReportCache } from './infrastructure/cache/RedisAnalyticsReportCache.js'
export { connectRedis, type RedisClient } from './infrastructure/cache/connectRedis.js'

export { connectMongo, disconnectMongo } from './infrastructure/database/connectMongo.js'
export { MongoUnitOfWork } from './infrastructure/database/MongoUnitOfWork.js'
export {
  watchBatchHistory,
  ensureBatchHistoryPreImages,
} from './infrastructure/persistence/watchBatchHistory.js'
export { watchAnalyticsReports } from './infrastructure/persistence/watchAnalyticsReports.js'

export {
  QUEUE_BATCH_PROCESS,
  QUEUE_BATCH_DELETE,
  QUEUE_ANALYTICS_REPORT_GENERATE,
  analyticsReportPeriodRoom,
} from './shared/queueNames.js'

export {
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  UnsupportedMediaTypeError,
  PayloadTooLargeError,
} from './shared/errors/ItemsErrors.js'
