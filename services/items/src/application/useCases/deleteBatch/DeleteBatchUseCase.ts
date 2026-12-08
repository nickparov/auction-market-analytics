import { QUEUE_BATCH_DELETE } from '@auction-market/items-core'
import type { BatchClaimRepo, BatchHistoryRepo } from '@auction-market/items-core'
import { ForbiddenError, NotFoundError, ValidationError } from '../../../shared/errors/ItemsErrors.js'
import type { JobQueuePublisher } from '../../ports/JobQueuePublisher.js'
import type { DeleteBatchInput } from './types/DeleteBatchInput.js'

// Mark batch deleting and enqueue delete work for the items-worker.
export class DeleteBatchUseCase {
  constructor(
    private readonly batchHistoryRepo: BatchHistoryRepo,
    private readonly batchClaimRepo: BatchClaimRepo,
    private readonly jobQueue: JobQueuePublisher,
  ) {}

  async execute(input: DeleteBatchInput): Promise<void> {
    const batch = await this.batchHistoryRepo.findById(input.batchId)
    if (!batch) {
      throw new NotFoundError('Batch not found')
    }
    if (batch.userId !== input.userId) {
      throw new ForbiddenError('Batch does not belong to the authenticated user')
    }
    if (batch.status === 'processing' || batch.status === 'pending') {
      throw new ValidationError('Cannot delete a batch that is still processing')
    }
    if (batch.status !== 'deleting') {
      await this.batchHistoryRepo.updateProgress(input.batchId, { status: 'deleting' })
    }

    // Drop any leftover upload lease so the worker can claim the delete immediately.
    await this.batchClaimRepo.releaseClaim(input.batchId)
    await this.jobQueue.publish(QUEUE_BATCH_DELETE, { batchId: input.batchId })
  }
}
