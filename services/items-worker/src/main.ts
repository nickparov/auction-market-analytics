import 'dotenv/config'
import { disconnectMongo } from '@auction-market/items-core'
import { loadWorkerConfig } from './infrastructure/config/loadWorkerConfig.js'
import { composeItemsWorker } from './composition.js'

const config = loadWorkerConfig()
const worker = await composeItemsWorker(config)

await worker.start()

async function shutdown(): Promise<void> {
  await worker.stop()
  await disconnectMongo()
  process.exit(0)
}

process.on('SIGINT', () => {
  void shutdown()
})
process.on('SIGTERM', () => {
  void shutdown()
})
