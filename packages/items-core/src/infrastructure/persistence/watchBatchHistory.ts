import type { ChangeStream } from 'mongodb'
import { BatchHistoryModel } from './models/BatchHistoryModel.js'

// Encapsulates BatchHistoryModel.watch so services need not import ORM models.
export function watchBatchHistory(
  pipeline: Record<string, unknown>[] = [],
  options?: {
    fullDocument?: 'updateLookup' | 'default' | 'whenAvailable' | 'required'
    fullDocumentBeforeChange?: 'off' | 'whenAvailable' | 'required'
  },
): ChangeStream {
  return BatchHistoryModel.watch(pipeline, options)
}

export async function ensureBatchHistoryPreImages(): Promise<void> {
  const db = BatchHistoryModel.db.db
  if (!db) {
    return
  }
  await db.command({
    collMod: BatchHistoryModel.collection.name,
    changeStreamPreAndPostImages: { enabled: true },
  })
}
