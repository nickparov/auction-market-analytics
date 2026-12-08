import { InMemoryMessagesRepository } from '../persistence/InMemoryMessagesRepository.js'
import { MongoMessagesRepository } from '../persistence/MongoMessagesRepository.js'
import { readMongoConfig } from '../config/mongoConfig.js'
import type { StorageKind } from '../config/storageKind.js'
import { connectMongo, disconnectMongo } from '../mongo/connectMongo.js'
import { Storage } from './Storage.js'

type StorageCreator = () => Promise<Storage>

const creatorsByKind: Record<StorageKind, StorageCreator> = {
  memory: async () =>
    new Storage(new InMemoryMessagesRepository(), async () => {}),
  mongo: async () => {
    await connectMongo(readMongoConfig())
    return new Storage(new MongoMessagesRepository(), disconnectMongo)
  },
}

export class StorageFactory {
  static async create(kind: StorageKind): Promise<Storage> {
    return creatorsByKind[kind]()
  }
}
