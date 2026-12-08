const DEFAULT_MONGO_URL = 'mongodb://localhost:27017'
const DEFAULT_MONGO_DB_NAME = 'chat'

export type MongoConfig = {
  url: string
  dbName: string
}

export function readMongoConfig(): MongoConfig {
  return {
    url: process.env.MONGO_URL ?? DEFAULT_MONGO_URL,
    dbName: process.env.MONGO_DB_NAME ?? DEFAULT_MONGO_DB_NAME,
  }
}
