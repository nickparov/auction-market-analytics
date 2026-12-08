# Generate analytics report

On-demand market analytics for a shared `(catalogItemId, from, to)` period. Period bounds are dump **`Time`** (same as list-observations `from`/`to`), not ingest `createdAt`. The API use case decides whether to **reuse** an existing report or **enqueue** new work; workers compute the result; Socket.IO fans updates out on the period room. Completed reports and observation pages are Redis-cached.

## End-to-end

```mermaid
flowchart TD
  UI["UI: Run market analytics"] --> Post["POST /v1/analytics-reports catalogItemId from to"]
  Post --> GenUC[GenerateAnalyticsReportUseCase]
  GenUC -->|reuse inFlight or fresh completed| Resp["200/202 AnalyticsReportDto"]
  GenUC -->|needs compute| Create["create pending analyticsReports row"]
  Create --> InvCreate[Redis: invalidate period + id]
  InvCreate --> Pub["RabbitMQ analytics.report.generate analyticsReportId"]
  Pub --> Resp
  Resp --> UI

  Pub --> Worker["items-worker consumer"]
  Worker --> Claim["claimById pending to processing"]
  Claim -->|lost race or already done| AckSkip[ack and skip]
  Claim -->|won| InvClaim[Redis: invalidate id + period]
  InvClaim --> Proc[AnalyticsReportProcessor]
  Proc --> Load["page observations via CachingAuctionItemRepo Time filter"]
  Load --> Calc["computeMarketAnalytics history buckets by Time"]
  Calc --> Done["markCompleted + result"]
  Done --> InvDone[Redis: invalidate then next read caches completed]
  InvDone --> Watcher["Mongo change stream"]
  Watcher --> Room["emit analytics-report-status-update to room analytics-report:catalogItemId:from:to"]
  Room --> UI2["UI upserts local report state"]
```

## GenerateAnalyticsReportUseCase decision tree

Entry: authenticated `userId` + `catalogItemId` + normalized `from`/`to`.

```mermaid
flowchart TD
  start([execute]) --> inFlight{"findInFlightForPeriod always Mongo"}
  inFlight -->|yes| returnInFlight[return existing DTO no publish]
  inFlight -->|no| fps[listFingerprintsByCatalogItem]
  fps --> hash[computeObservationsHash]
  hash --> completed{"findLatestForPeriod Redis then Mongo"}
  completed -->|yes and hash matches| returnCached[return completed DTO no publish]
  completed -->|none or hash mismatch| createRow["create AnalyticsReport pending + observationsHash"]
  createRow --> publish["publish analytics.report.generate"]
  publish --> returnPending[return pending DTO]
```

## Redis (analytics report)

| Key | Role |
| --- | --- |
| `analytics:id:{id}` | Cached `findById` |
| `analytics:ver:{catalogItemId}:{from}:{to}` | Period version; bumped on create/claim/complete/fail |
| `analytics:latest:{ver}:{catalogItemId}:{from}:{to}` | Cached completed latest for period (5m TTL) |

`findInFlightForPeriod`, `claimById`, and `touchClaim` always hit Mongo so concurrent generate stays correct.

## Related paths

| Path | Role |
|---|---|
| `GET /v1/analytics-reports?catalogItemId&from&to` | Hydrate on open (lookup); does not enqueue |
| Socket `join-analytics-report-period` | Subscribe to the period room **before/when** viewing; not after POST |
| `observationsHash` | Freshness — same period with new listings forces recompute |

## Key files

- API use case: `services/items/src/application/useCases/analyticsReports/GenerateAnalyticsReportUseCase.ts`
- Worker: `packages/items-core/src/application/services/AnalyticsReportProcessor.ts`
- Queue consumers: `services/items-worker/src/infrastructure/rabbit/createQueueConsumers.ts`
- Cache: `packages/items-core/src/infrastructure/cache/CachingAnalyticsReportRepo.ts`
- Room helper: `packages/items-core/src/shared/queueNames.ts` → `analyticsReportPeriodRoom`
- UI: `UI/src/pages/dashboard/chart/hooks/useMarketAnalytics.ts`
