# Delete batch

API marks the batch `deleting` and enqueues `batch.delete`. Worker claims by `batchId` and runs the shared `compensateBatchWrites` path (chunked ref decrements inside `uow.runInTransaction`, then joins/catalog cleanup), invalidates Redis after each chunk commit, then removes the history row.

```mermaid
flowchart TD
  api[DeleteBatchUseCase]
  mark[status deleting]
  free[releaseClaim]
  pub["RabbitMQ batch.delete batchId"]
  worker[items-worker consumer]
  reclaim[reclaimStaleClaims]
  claim[claimDeleteById]
  compensate[compensateBatchWrites]
  list[listByBatchId associations]
  chunk[for each CHUNK_SIZE]
  txn["uow.runInTransaction"]
  dec[bulkDecrementReferenceCounts]
  orphans[deleteUnreferenced auctions]
  invObs[Redis after commit]
  touch[touchClaim]
  joins[deleteByBatchId]
  cats[deleteUnused catalogs]
  invCat[Redis: bump catalog search + drop id keys]
  file[unlink staged file if any]
  hist[delete batchHistory]

  api --> mark --> free --> pub --> worker
  worker --> reclaim --> claim
  claim -->|not claimed| ackSkip[ack and skip]
  claim -->|won| compensate
  compensate --> list --> chunk
  chunk --> txn --> dec --> orphans
  orphans -->|after commit| invObs --> touch --> chunk
  chunk -->|done| joins --> cats --> invCat --> file --> hist
```

## Notes

- API only marks `deleting`, clears any leftover upload lease, and publishes; it does not run refcount cleanup
- `claimDeleteById` matches `status=deleting` for that id (Mongo claim is the lock)
- Without `releaseClaim` after upload (or on delete), a leftover lease can block the claim until reclaim TTL (~15m)
- Process failure and user delete share `compensateBatchWrites` (batch↔item join ledger)
- Each chunk decrements auction `referenceCount` by association `occurrences`, then deletes auctions at `referenceCount <= 0`
- Catalog cleanup only removes catalogs no longer referenced by any auction
- Lease is refreshed with `touchClaim` during long deletes
- Cannot delete while status is still `pending` or `processing`
