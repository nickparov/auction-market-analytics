# Process batch

API stages the upload and enqueues `batch.process`. Workers claim by `batchId`, stream the staged auction dump JSON, flush chunks inside a `UnitOfWork` transaction (invalidating Redis only after commit), then complete. On failure, committed chunks are compensated via the batch↔item join ledger before the batch is marked `failed`.

## End-to-end

```mermaid
flowchart TD
  api[UploadBatchUseCase]
  stage[create pending batchHistory + staged file]
  pub["RabbitMQ batch.process batchId"]
  worker[items-worker consumer]
  reclaim[reclaimStaleClaims]
  claim[claimUploadById]
  load[findById + staged path]
  stream[stream JSON array rows]
  parse[parseAuctionItemFields]
  fp[computeAuctionFingerprint]
  buf[buffer pendingChunk]
  flush[flushChunk]
  progress[updateProgress + touchClaim]
  rem[flush remainder]
  done[status completed]
  compensate[compensateBatchWrites]
  fail[status failed]
  release[releaseClaim]
  unlink[unlink staged file]

  api --> stage --> pub --> worker
  worker --> reclaim --> claim
  claim -->|not claimed| ackSkip[ack and skip]
  claim -->|won| load --> stream
  stream --> parse
  parse -->|ValidationError| stream
  parse --> fp --> buf
  buf -->|size >= 1000| flush
  flush --> progress --> stream
  stream -->|EOF| rem
  rem --> done
  stream -->|error| compensate --> fail
  done --> unlink --> release
  fail --> unlink --> release
```

## flushChunk (per chunk)

```mermaid
flowchart TD
  collapse[collapse by fingerprint + occurrences]
  txn["uow.runInTransaction"]
  catalog[resolveIdentities for uncached catalogs]
  upsert[upsertByFingerprints]
  joins[bulkUpsertAssociations]
  invCat[Redis: bump catalog search version]
  invObs[Redis: bump observation versions for catalogIds]

  collapse --> txn
  txn --> catalog --> upsert --> joins
  joins -->|after commit| invCat
  joins -->|after commit| invObs
```

## Failure compensate

Committed work is tracked by `batchItems` joins (`batchId`, `itemId`, `occurrences`). Compensate reuses the same undo path as delete:

1. Chunked `bulkDecrementReferenceCounts` + `deleteUnreferenced` (each chunk in `uow.runInTransaction`)
2. Invalidate observation cache for touched catalog ids
3. `deleteByBatchId` associations
4. `deleteUnused` catalogs

Process failure keeps the batch history row as `failed`. User delete runs compensate then removes batch history.

## Notes

- Claim sets `status=processing`, `claimedAt`, `claimedBy` (Mongo is the lock; Rabbit may deliver duplicates)
- Invalid rows are skipped; they do not fail the batch
- Duplicate fingerprints in a chunk become one upsert with an occurrence count (feeds auction `referenceCount`)
- In-batch `catalogCache` avoids repeat catalog lookups within the file; it is updated only after a chunk txn commits
- Redis invalidation runs only after `runInTransaction` succeeds
- On exit (success, failure, or skip), `releaseClaim` clears the lease so a later delete can be claimed immediately
- Staged upload file is removed after processing
- Idempotency: same client `idempotencyKey` reuses the pending batch and re-publishes if still pending
- Readers may still see committed chunks while status is `processing`; a failed run rolls those contributions back
