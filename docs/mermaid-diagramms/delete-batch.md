# Delete batch

API marks the batch `deleting` and enqueues `batch.delete`. Worker claims by `batchId` and bulk-cleans associations, auctions, catalogs (invalidating Redis), then the history row.

```mermaid
flowchart TD
  api[DeleteBatchUseCase]
  mark[status deleting]
  free[releaseClaim]
  pub["RabbitMQ batch.delete batchId"]
  worker[items-worker consumer]
  reclaim[reclaimStaleClaims]
  claim[claimDeleteById]
  list[listByBatchId associations]
  chunk[for each CHUNK_SIZE]
  dec[bulkDecrementReferenceCounts]
  orphans[deleteUnreferenced auctions]
  invObs[Redis: bump observation versions for touched catalogIds]
  touch[touchClaim]
  joins[deleteByBatchId]
  cats[deleteUnused catalogs]
  invCat[Redis: bump catalog search + drop id keys]
  file[unlink staged file if any]
  hist[delete batchHistory]

  api --> mark --> free --> pub --> worker
  worker --> reclaim --> claim
  claim -->|not claimed| ackSkip[ack and skip]
  claim -->|won| list --> chunk
  chunk --> dec --> orphans --> invObs --> touch --> chunk
  chunk -->|done| joins --> cats --> invCat --> file --> hist
```

## Notes

- API only marks `deleting`, clears any leftover upload lease, and publishes; it does not run refcount cleanup
- `claimDeleteById` matches `status=deleting` for that id (Mongo claim is the lock)
- Without `releaseClaim` after upload (or on delete), a leftover lease can block the claim until reclaim TTL (~15m)
- Each chunk decrements auction `referenceCount` by association `occurrences`, then deletes auctions at `referenceCount <= 0`
- Catalog cleanup only removes catalogs no longer referenced by any auction
- Lease is refreshed with `touchClaim` during long deletes
- Cannot delete while status is still `pending` or `processing`
