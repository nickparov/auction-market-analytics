import { createReadStream } from "node:fs";
import { unlink } from "node:fs/promises";
import streamJson from "stream-json";
import StreamArray from "stream-json/streamers/StreamArray.js";

const parser = streamJson.parser;
const streamArray = StreamArray.streamArray;
import type { AuctionItemFields } from "../../domain/AuctionItem.js";
import { BatchItem } from "../../domain/BatchItem.js";
import {
  catalogIdentityKey,
  type CatalogItemRepo,
} from "../ports/CatalogItemRepo.js";
import type { AuctionItemRepo } from "../ports/AuctionItemRepo.js";
import type { BatchClaimRepo } from "../ports/BatchClaimRepo.js";
import type { BatchHistoryRepo } from "../ports/BatchHistoryRepo.js";
import type { BatchItemRepo } from "../ports/BatchItemRepo.js";
import type { CatalogItemCache } from "../ports/CatalogItemCache.js";
import type { ObservationListCache } from "../ports/ObservationListCache.js";
import type { UnitOfWork } from "../ports/UnitOfWork.js";
import { ValidationError } from "../../shared/errors/ItemsErrors.js";
import { parseAuctionItemFields } from "./AuctionItemValidator.js";
import { computeAuctionFingerprint } from "./FingerprintService.js";
import { normalizeItemName } from "./NameNormalizer.js";

const CHUNK_SIZE = 1000;

type PreparedRow = {
  fields: AuctionItemFields;
  fingerprint: string;
  normalizedName: string;
};

// Worker-side batch lifecycle: process staged uploads and bulk-delete claimed batches.
export class BatchProcessor {
  constructor(
    private readonly batchHistoryRepo: BatchHistoryRepo,
    private readonly batchClaimRepo: BatchClaimRepo,
    private readonly batchItemRepo: BatchItemRepo,
    private readonly catalogItemRepo: CatalogItemRepo,
    private readonly auctionItemRepo: AuctionItemRepo,
    private readonly uow: UnitOfWork,
    private readonly catalogItemCache: CatalogItemCache,
    private readonly observationListCache: ObservationListCache,
  ) {}

  // Turn a staged auction dump JSON upload into catalog + auction rows, reporting progress as it goes.
  async processBatch(batchId: string): Promise<void> {
    let stagedFilePath: string | null = null;

    try {
      // Bail if the batch vanished or was queued for delete while we were claiming it.
      const batch = await this.batchHistoryRepo.findById(batchId);
      if (!batch || batch.status === "deleting") {
        console.log(`[process ${batchId}] skip (missing or deleting)`);
        return;
      }

      stagedFilePath =
        await this.batchHistoryRepo.findStagedFilePath(batchId);
      if (!stagedFilePath) {
        console.error(`[process ${batchId}] staged file missing`);
        await this.batchHistoryRepo.updateProgress(batchId, {
          status: "failed",
          error: "Staged upload file missing",
          completedAt: new Date(),
        });
        return;
      }

      console.log(`[process ${batchId}] start streaming ${stagedFilePath}`);
      await this.batchHistoryRepo.updateProgress(batchId, {
        status: "processing",
      });

      let processedItems = 0;
      let newItems = 0;
      let totalItems = 0;
      // Reuse catalog ids within this file so repeated item identities skip extra lookups.
      const catalogCache = new Map<string, string>();
      let pendingChunk: PreparedRow[] = [];

      try {
        // Stream the JSON array so a ~100k-row upload never sits fully in memory.
        const pipeline = createReadStream(stagedFilePath)
          .pipe(parser())
          .pipe(streamArray());

        for await (const chunk of pipeline as AsyncIterable<{
          value: unknown;
        }>) {
          totalItems += 1;

          // Normalize each row; skip invalid listings so one bad object does not fail the batch.
          try {
            const fields = parseAuctionItemFields(chunk.value);
            pendingChunk.push({
              fields,
              fingerprint: computeAuctionFingerprint(fields),
              normalizedName: normalizeItemName(fields.Name),
            });
          } catch (error) {
            if (error instanceof ValidationError) {
              continue;
            }
            throw error;
          }

          // Flush every CHUNK_SIZE rows via bulk upserts, report progress, then refresh the lease.
          if (pendingChunk.length >= CHUNK_SIZE) {
            const flushed = await this.flushChunk(
              batchId,
              pendingChunk,
              catalogCache,
            );
            processedItems += flushed.processedItems;
            newItems += flushed.newItems;
            pendingChunk = [];
            await this.batchHistoryRepo.updateProgress(batchId, {
              totalItems,
              processedItems,
              newItems,
              status: "processing",
            });
            await this.batchClaimRepo.touchClaim(batchId);
            console.log(
              `[process ${batchId}] flushed chunk total=${totalItems} processed=${processedItems} new=${newItems}`,
            );
          }
        }

        // Remainder after the last full chunk.
        if (pendingChunk.length > 0) {
          console.log(
            `[process ${batchId}] flushing remainder rows=${pendingChunk.length}`,
          );
          const flushed = await this.flushChunk(
            batchId,
            pendingChunk,
            catalogCache,
          );
          processedItems += flushed.processedItems;
          newItems += flushed.newItems;
        }

        await this.batchHistoryRepo.updateProgress(batchId, {
          status: "completed",
          totalItems,
          processedItems,
          newItems,
          completedAt: new Date(),
        });
        console.log(
          `[process ${batchId}] completed total=${totalItems} processed=${processedItems} new=${newItems}`,
        );
      } catch (error) {
        // Infra/unexpected errors: roll back committed chunks, then mark failed.
        const message =
          error instanceof Error ? error.message : "Batch processing failed";
        console.error(`[process ${batchId}] failed: ${message}`);

        let failureError = message;
        try {
          console.log(`[process ${batchId}] compensating committed chunks`);
          await this.compensateBatchWrites(batchId);
        } catch (compensateError) {
          const compensateMessage =
            compensateError instanceof Error
              ? compensateError.message
              : "Batch compensate failed";
          console.error(
            `[process ${batchId}] compensate failed: ${compensateMessage}`,
          );
          failureError = `${message}; compensate failed: ${compensateMessage}`;
        }

        await this.batchHistoryRepo.updateProgress(batchId, {
          status: "failed",
          totalItems,
          processedItems: 0,
          newItems: 0,
          error: failureError,
          completedAt: new Date(),
        });
      } finally {
        // Staged upload is disposable once processing finishes or fails.
        console.log(`[process ${batchId}] removing staged file`);
        await unlink(stagedFilePath).catch(() => undefined);
      }
    } finally {
      // Free the upload lease so a following delete (or reclaim) can claim immediately.
      await this.batchClaimRepo.releaseClaim(batchId);
    }
  }

  // Bulk-decrements refs and removes orphan auctions/catalogs for a claimed deleting batch.
  async deleteBatch(batchId: string): Promise<void> {
    const batch = await this.batchHistoryRepo.findById(batchId);
    if (!batch || batch.status !== "deleting") {
      console.log(`[delete ${batchId}] skip (missing or not deleting)`);
      return;
    }

    console.log(`[delete ${batchId}] start compensate`);
    await this.compensateBatchWrites(batchId);

    const stagedFilePath =
      await this.batchHistoryRepo.findStagedFilePath(batchId);
    if (stagedFilePath) {
      console.log(`[delete ${batchId}] removing staged file`);
      await unlink(stagedFilePath).catch(() => undefined);
    }

    await this.batchHistoryRepo.delete(batchId);
    console.log(`[delete ${batchId}] removed batch history`);
  }

  // Undo this batch's ledger: decrement refs, drop orphans/joins, remove unused catalogs.
  private async compensateBatchWrites(batchId: string): Promise<void> {
    const associations = await this.batchItemRepo.listByBatchId(batchId);
    console.log(
      `[compensate ${batchId}] associations=${associations.length}`,
    );
    const catalogIds = new Set<string>();

    for (let offset = 0; offset < associations.length; offset += CHUNK_SIZE) {
      const chunk = associations.slice(offset, offset + CHUNK_SIZE);
      const deltas = chunk.map((association) => ({
        id: association.itemId,
        by: association.occurrences,
      }));

      const touchedCatalogIds = await this.uow.runInTransaction(async () => {
        const ids = await this.auctionItemRepo.bulkDecrementReferenceCounts(
          deltas,
        );
        await this.auctionItemRepo.deleteUnreferenced(
          deltas.map((delta) => delta.id),
        );
        return ids;
      });

      for (const catalogId of touchedCatalogIds) {
        catalogIds.add(catalogId);
      }
      await this.observationListCache.invalidateCatalogIds(touchedCatalogIds);
      await this.batchClaimRepo.touchClaim(batchId);
      console.log(
        `[compensate ${batchId}] chunk offset=${offset} size=${chunk.length}`,
      );
    }

    console.log(`[compensate ${batchId}] removing batch joins`);
    await this.batchItemRepo.deleteByBatchId(batchId);
    console.log(
      `[compensate ${batchId}] removing unused catalogs candidates=${catalogIds.size}`,
    );
    await this.catalogItemRepo.deleteUnused([...catalogIds]);
  }

  // Persist one chunk atomically: catalogs + auctions + joins, then invalidate Redis.
  private async flushChunk(
    batchId: string,
    rows: PreparedRow[],
    catalogCache: Map<string, string>,
  ): Promise<{ processedItems: number; newItems: number }> {
    // Same auction fingerprint in this chunk → one upsert, with occurrence count for the join.
    const collapsed = new Map<
      string,
      { row: PreparedRow; occurrences: number }
    >();
    for (const row of rows) {
      const existing = collapsed.get(row.fingerprint);
      if (existing) {
        existing.occurrences += 1;
      } else {
        collapsed.set(row.fingerprint, { row, occurrences: 1 });
      }
    }

    const identities = [...collapsed.values()].map(({ row }) => ({
      name: row.fields.Name,
      normalizedName: row.normalizedName,
    }));

    const uncached = identities.filter(
      (identity) =>
        !catalogCache.has(catalogIdentityKey(identity.normalizedName)),
    );

    // Local catalog map so a txn retry/abort never pollutes the in-memory cache.
    const { newItems, catalogIds, resolvedEntries } =
      await this.uow.runInTransaction(async () => {
        const localCatalog = new Map(catalogCache);
        if (uncached.length > 0) {
          const resolved =
            await this.catalogItemRepo.resolveIdentities(uncached);
          for (const [key, id] of resolved) {
            localCatalog.set(key, id);
          }
        }

        const auctionEntries = [...collapsed.values()].map(
          ({ row, occurrences }) => {
            const catalogItemId = localCatalog.get(
              catalogIdentityKey(row.normalizedName),
            );
            if (!catalogItemId) {
              throw new Error(
                `Catalog id missing for name=${row.normalizedName}`,
              );
            }
            return {
              fingerprint: row.fingerprint,
              catalogItemId,
              fields: row.fields,
              occurrences,
            };
          },
        );

        const upsertResults =
          await this.auctionItemRepo.upsertByFingerprints(auctionEntries);
        let created = 0;
        const associations: BatchItem[] = [];
        for (const result of upsertResults) {
          if (result.wasNew) {
            created += 1;
          }
          const collapsedRow = collapsed.get(result.fingerprint);
          associations.push(
            new BatchItem(
              batchId,
              result.id,
              collapsedRow?.occurrences ?? 1,
              result.wasNew,
            ),
          );
        }

        await this.batchItemRepo.bulkUpsertAssociations(associations);

        return {
          newItems: created,
          catalogIds: [
            ...new Set(auctionEntries.map((entry) => entry.catalogItemId)),
          ],
          resolvedEntries: [...localCatalog.entries()],
        };
      });

    for (const [key, id] of resolvedEntries) {
      catalogCache.set(key, id);
    }

    // Redis only after the Mongo txn commits.
    if (uncached.length > 0) {
      await this.catalogItemCache.invalidateAllSearches();
    }
    await this.observationListCache.invalidateCatalogIds(catalogIds);

    return { processedItems: rows.length, newItems };
  }
}
