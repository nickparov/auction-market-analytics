import mongoose from 'mongoose'
import type { UnitOfWork } from '../../application/ports/UnitOfWork.js'
import { runWithMongoSession } from './mongoTransactionContext.js'

// Mongo-backed UnitOfWork: one ClientSession per runInTransaction, visible to adapters via ALS.
export class MongoUnitOfWork implements UnitOfWork {
  async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    const session = await mongoose.startSession()
    try {
      let result!: T
      await session.withTransaction(async () => {
        result = await runWithMongoSession(session, work)
      })
      return result
    } finally {
      await session.endSession()
    }
  }
}
