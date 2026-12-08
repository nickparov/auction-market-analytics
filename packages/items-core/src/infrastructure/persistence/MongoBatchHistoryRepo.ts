import { BatchHistory } from '../../domain/BatchHistory.js'
import { BatchHistoryModel } from './models/BatchHistoryModel.js'
import type {
  BatchHistoryRepo,
  BatchListQuery,
  BatchListResult,
  BatchProgressUpdate,
  CreateBatchInput,
} from '../../application/ports/BatchHistoryRepo.js'

export class MongoBatchHistoryRepo implements BatchHistoryRepo {
  async create(input: CreateBatchInput): Promise<BatchHistory> {
    const { batch, stagedFilePath, idempotencyKey } = input
    await BatchHistoryModel.create({
      _id: batch.id,
      userId: batch.userId,
      status: batch.status,
      totalItems: batch.totalItems,
      processedItems: batch.processedItems,
      newItems: batch.newItems,
      createdAt: batch.createdAt,
      completedAt: batch.completedAt,
      error: batch.error,
      stagedFilePath,
      idempotencyKey,
    })
    return new BatchHistory(
      batch.id,
      batch.userId,
      batch.status,
      batch.totalItems,
      batch.processedItems,
      batch.newItems,
      batch.createdAt,
      batch.completedAt,
      batch.error,
      idempotencyKey,
    )
  }

  async findById(id: string): Promise<BatchHistory | null> {
    const document = await BatchHistoryModel.findById(id).lean()
    return document ? this.toEntity(document) : null
  }

  async findByIdempotencyKey(userId: string, idempotencyKey: string): Promise<BatchHistory | null> {
    const document = await BatchHistoryModel.findOne({ userId, idempotencyKey }).lean()
    return document ? this.toEntity(document) : null
  }

  async findStagedFilePath(id: string): Promise<string | null> {
    const document = await BatchHistoryModel.findById(id).select('stagedFilePath').lean()
    return document?.stagedFilePath ?? null
  }

  async listByUser(query: BatchListQuery): Promise<BatchListResult> {
    const filter = { userId: query.userId }
    const [documents, total] = await Promise.all([
      BatchHistoryModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(query.offset)
        .limit(query.limit)
        .lean(),
      BatchHistoryModel.countDocuments(filter),
    ])

    return {
      batches: documents.map((document) => this.toEntity(document)),
      total,
    }
  }

  async updateProgress(id: string, update: BatchProgressUpdate): Promise<BatchHistory> {
    const document = await BatchHistoryModel.findByIdAndUpdate(id, { $set: update }, {
      returnDocument: 'after',
    }).lean()
    if (!document) {
      throw new Error(`Batch ${id} not found`)
    }
    return this.toEntity(document)
  }

  async delete(id: string): Promise<void> {
    await BatchHistoryModel.deleteOne({ _id: id })
  }

  private toEntity(document: {
    _id: string
    userId: string
    status: BatchHistory['status']
    totalItems: number
    processedItems: number
    newItems: number
    createdAt: Date
    completedAt?: Date | null
    error?: string | null
    idempotencyKey?: string | null
  }): BatchHistory {
    return new BatchHistory(
      document._id,
      document.userId,
      document.status,
      document.totalItems,
      document.processedItems,
      document.newItems,
      document.createdAt,
      document.completedAt ?? undefined,
      document.error ?? undefined,
      document.idempotencyKey ?? undefined,
    )
  }
}
