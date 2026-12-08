import { BatchHistoryModel } from './models/BatchHistoryModel.js'
import type { BatchClaimRepo, ClaimedBatch } from '../../application/ports/BatchClaimRepo.js'

// Lease operations on the shared batchHistory collection (claim fields only).
export class MongoBatchClaimRepo implements BatchClaimRepo {
  async claimUploadById(
    batchId: string,
    workerId: string,
    staleBefore: Date,
  ): Promise<ClaimedBatch | null> {
    const document = await BatchHistoryModel.findOneAndUpdate(
      {
        _id: batchId,
        $or: [
          { status: 'pending' },
          { status: 'processing', claimedAt: { $lt: staleBefore } },
        ],
      },
      {
        $set: {
          status: 'processing',
          claimedAt: new Date(),
          claimedBy: workerId,
        },
      },
      { returnDocument: 'after' },
    ).lean()

    if (!document) {
      return null
    }

    return { id: document._id, stagedFilePath: document.stagedFilePath }
  }

  async claimDeleteById(
    batchId: string,
    workerId: string,
    staleBefore: Date,
  ): Promise<ClaimedBatch | null> {
    const document = await BatchHistoryModel.findOneAndUpdate(
      {
        _id: batchId,
        status: 'deleting',
        $or: [
          { claimedAt: null },
          { claimedAt: { $exists: false } },
          { claimedAt: { $lt: staleBefore } },
        ],
      },
      {
        $set: {
          claimedAt: new Date(),
          claimedBy: workerId,
        },
      },
      { returnDocument: 'after' },
    ).lean()

    if (!document) {
      return null
    }

    return { id: document._id, stagedFilePath: document.stagedFilePath ?? '' }
  }

  async touchClaim(id: string): Promise<void> {
    await BatchHistoryModel.updateOne({ _id: id }, { $set: { claimedAt: new Date() } })
  }

  async releaseClaim(id: string): Promise<void> {
    await BatchHistoryModel.updateOne(
      { _id: id },
      { $unset: { claimedAt: 1, claimedBy: 1 } },
    )
  }

  async reclaimStaleClaims(staleBefore: Date): Promise<number> {
    const [processingResult, deletingResult] = await Promise.all([
      BatchHistoryModel.updateMany(
        {
          status: 'processing',
          claimedAt: { $lt: staleBefore },
        },
        {
          $set: { status: 'pending' },
          $unset: { claimedAt: 1, claimedBy: 1 },
        },
      ),
      BatchHistoryModel.updateMany(
        {
          status: 'deleting',
          claimedAt: { $lt: staleBefore },
        },
        {
          $unset: { claimedAt: 1, claimedBy: 1 },
        },
      ),
    ])
    return processingResult.modifiedCount + deletingResult.modifiedCount
  }
}
