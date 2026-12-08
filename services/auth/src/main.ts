import 'dotenv/config'
import { composeAuthService } from './composition.js'
import { loadConfig } from './infrastructure/config/loadConfig.js'

const config = loadConfig()

const authService = await composeAuthService(config).catch((error: unknown) => {
  console.error('failed to start auth service', error)
  process.exit(1)
})

await authService.listen()
console.log(`Auth service listening on port ${config.port}`)

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void authService.close().finally(() => process.exit(0))
  })
}
