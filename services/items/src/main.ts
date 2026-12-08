import 'dotenv/config'
import { composeItemsApp } from './composition.js'
import { loadConfig } from './infrastructure/config/loadConfig.js'
import { disconnectMongo } from '@auction-market/items-core'

const config = loadConfig()
const app = await composeItemsApp(config)

app.httpServer.listen(config.port, () => {
  console.log(`ItemsService listening on http://localhost:${config.port}`)
  app.startWatcher()
})

async function shutdown(): Promise<void> {
  await app.stop()
  await disconnectMongo()
  process.exit(0)
}

process.on('SIGINT', () => {
  void shutdown()
})
process.on('SIGTERM', () => {
  void shutdown()
})
