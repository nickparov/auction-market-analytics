import { readPublicKeyPem } from '../auth/AccessTokenVerifier.js'

const DEFAULT_PORT = 3001
const DEFAULT_DB = 'items'
const DEFAULT_MAX_UPLOAD_BYTES = 104857600
const DEFAULT_UPLOAD_DIR = './uploads'
const DEFAULT_SOCKET_PATH = '/ws/items/'
const DEFAULT_ISSUER = 'auction-market-auth'
const DEFAULT_AUDIENCE = 'auction-market-app'

export type ItemsConfig = {
  port: number
  trustProxy: boolean
  mongoUrl: string
  mongoDbName: string
  maxUploadBytes: number
  uploadDir: string
  socketPath: string
  rabbitUrl: string
  redisUrl: string
  jwt: {
    publicKeyPem: string
    issuer: string
    audience: string
  }
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ItemsConfig {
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
    port: Number(env.PORT ?? DEFAULT_PORT),
    trustProxy: (env.TRUST_PROXY ?? 'false').toLowerCase() === 'true',
    mongoUrl,
    mongoDbName: env.MONGO_DB_NAME ?? DEFAULT_DB,
    maxUploadBytes: Number(env.MAX_UPLOAD_BYTES ?? DEFAULT_MAX_UPLOAD_BYTES),
    uploadDir: env.UPLOAD_DIR ?? DEFAULT_UPLOAD_DIR,
    socketPath: env.SOCKET_PATH ?? DEFAULT_SOCKET_PATH,
    rabbitUrl,
    redisUrl,
    jwt: {
      publicKeyPem: readPublicKeyPem(env),
      issuer: env.JWT_ISSUER ?? DEFAULT_ISSUER,
      audience: env.JWT_AUDIENCE ?? DEFAULT_AUDIENCE,
    },
  }
}
