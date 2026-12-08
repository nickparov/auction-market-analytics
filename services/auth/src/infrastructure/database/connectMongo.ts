import mongoose from 'mongoose'

export interface MongoConnection {
  close(): Promise<void>
}

export async function connectMongo(url: string, dbName: string): Promise<MongoConnection> {
  await mongoose.connect(url, { dbName })

  return {
    close: () => mongoose.disconnect(),
  }
}
