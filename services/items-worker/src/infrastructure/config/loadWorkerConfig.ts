const DEFAULT_DB = 'items'
const DEFAULT_LEASE_TTL_MS = 15 * 60 * 1000
const DEFAULT_METRICS_PORT = 9100

export type ItemsWorkerConfig = {
  mongoUrl: string
  mongoDbName: string
  rabbitUrl: string
  redisUrl: string
  leaseTtlMs: number
  workerId: string
  metricsPort: number
}

export function loadWorkerConfig(env: NodeJS.ProcessEnv = process.env): ItemsWorkerConfig {
  const mongoUrl = env.MONGO_URL
  if (!mongoUrl) {
    throw new Error('Missing required environment variable MONGO_URL')
  }
  const rabbitUrl = env.RABBITMQ_URL
  if (!rabbitUrl) {
    throw new Error('Missing required environment variable RABBITMQ_URL')
  }
  const redisUrl = env.REDIS_URL
  if (!redisUrl) {
    throw new Error('Missing required environment variable REDIS_URL')
  }

  return {
    mongoUrl,
    mongoDbName: env.MONGO_DB_NAME ?? DEFAULT_DB,
    rabbitUrl,
    redisUrl,
    leaseTtlMs: Number(env.WORKER_LEASE_TTL_MS ?? DEFAULT_LEASE_TTL_MS),
    workerId: env.WORKER_ID ?? `items-worker-${process.pid}`,
    metricsPort: Number(env.METRICS_PORT ?? DEFAULT_METRICS_PORT),
  }
}
