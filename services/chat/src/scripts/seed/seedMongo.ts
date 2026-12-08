import 'dotenv/config'
import mongoose from 'mongoose'
import { MessageModel } from '../../infrastructure/persistence/models/MessageModel.js'
import { readMongoConfig } from '../../infrastructure/config/mongoConfig.js'
import { connectMongo, disconnectMongo } from '../../infrastructure/mongo/connectMongo.js'
import { seedMessages, type SeedMessage } from './seedMessages.js'

const MS_PER_MINUTE = 60_000

/**
 * Drops the configured database and refills it with seed data. Destructive by design.
 */
async function seedMongo(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed: NODE_ENV is production')
  }

  const config = readMongoConfig()
  console.log(`seeding — url=${config.url}, db=${config.dbName}`)

  await connectMongo(config)

  try {
    await mongoose.connection.dropDatabase()
    await MessageModel.syncIndexes()

    const now = Date.now()
    const insertedMessages = await MessageModel.insertMany(
      seedMessages.map((seedMessage) => toMessageRecord(seedMessage, now)),
    )

    console.log(`seeded ${insertedMessages.length} messages`)
  } finally {
    await disconnectMongo()
  }
}

function toMessageRecord({ minutesAgo, ...newMessage }: SeedMessage, now: number) {
  return { ...newMessage, sentAt: new Date(now - minutesAgo * MS_PER_MINUTE) }
}

seedMongo().catch((error: unknown) => {
  console.error('seeding failed', error)
  process.exit(1)
})
