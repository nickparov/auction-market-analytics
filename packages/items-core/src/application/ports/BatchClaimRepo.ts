export type ClaimedBatch = {
  id: string
  stagedFilePath: string
}

// Worker lease port: atomic claim by id (queue-driven), heartbeat, and stale reclaim.
export interface BatchClaimRepo {
  // Claim a specific pending upload (or reclaim expired processing lease for that id).
  claimUploadById(batchId: string, workerId: string, staleBefore: Date): Promise<ClaimedBatch | null>
  // Claim a specific deleting batch (or reclaim expired delete lease for that id).
  claimDeleteById(batchId: string, workerId: string, staleBefore: Date): Promise<ClaimedBatch | null>
  touchClaim(id: string): Promise<void>
  releaseClaim(id: string): Promise<void>
  reclaimStaleClaims(staleBefore: Date): Promise<number>
}
