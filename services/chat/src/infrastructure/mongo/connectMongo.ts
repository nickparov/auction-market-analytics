import mongoose from 'mongoose'
import type { MongoConfig } from '../config/mongoConfig.js'

export async function connectMongo(config: MongoConfig): Promise<void> {
  await mongoose.connect(config.url, { dbName: config.dbName })
}

export async function disconnectMongo(): Promise<void> {
  await mongoose.disconnect()
}
