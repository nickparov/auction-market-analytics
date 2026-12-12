import { AsyncLocalStorage } from 'node:async_hooks'
import type { ClientSession } from 'mongoose'

const storage = new AsyncLocalStorage<ClientSession>()

// Bind the active Mongo session for adapters inside UnitOfWork.runInTransaction.
export function runWithMongoSession<T>(session: ClientSession, work: () => Promise<T>): Promise<T> {
  return storage.run(session, work)
}

export function getMongoSession(): ClientSession | undefined {
  return storage.getStore()
}

export function isInMongoTransaction(): boolean {
  return storage.getStore() !== undefined
}
