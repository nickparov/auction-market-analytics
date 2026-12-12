import {
  readPublicKeyPem,
  type CookieSameSite,
} from '@auction-market/auth-tools'

const DEFAULT_PORT = 3001
const DEFAULT_DB = 'items'
const DEFAULT_MAX_UPLOAD_BYTES = 104857600
const DEFAULT_UPLOAD_DIR = './uploads'
const DEFAULT_SOCKET_PATH = '/ws/items/'
const DEFAULT_ISSUER = 'auction-market-auth'
const DEFAULT_AUDIENCE = 'auction-market-app'
const DEFAULT_AUTH_BASE_URL = 'http://auth:3002'
const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 900
const DEFAULT_REFRESH_TOKEN_TTL_SECONDS = 2592000
const DEFAULT_COOKIE_SAME_SITE: CookieSameSite = 'lax'
const SAME_SITE_VALUES: readonly CookieSameSite[] = ['lax', 'strict', 'none']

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
  auth: {
    baseUrl: string
    internalServiceSecret: string
  }
  cookies: {
    secure: boolean
    sameSite: CookieSameSite
    accessTokenTtlSeconds: number
    refreshTokenTtlSeconds: number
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
  const internalServiceSecret = env.INTERNAL_SERVICE_SECRET
  if (!internalServiceSecret) {
    throw new Error('Missing required environment variable INTERNAL_SERVICE_SECRET')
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
    auth: {
      baseUrl: env.AUTH_INTERNAL_URL ?? DEFAULT_AUTH_BASE_URL,
      internalServiceSecret,
    },
    cookies: {
      secure: (env.COOKIE_SECURE ?? 'false').toLowerCase() === 'true',
      sameSite: readSameSite(env),
      accessTokenTtlSeconds: Number(env.ACCESS_TOKEN_TTL_SECONDS ?? DEFAULT_ACCESS_TOKEN_TTL_SECONDS),
      refreshTokenTtlSeconds: Number(env.REFRESH_TOKEN_TTL_SECONDS ?? DEFAULT_REFRESH_TOKEN_TTL_SECONDS),
    },
  }
}

function readSameSite(env: NodeJS.ProcessEnv): CookieSameSite {
  const rawValue = (env.COOKIE_SAME_SITE ?? DEFAULT_COOKIE_SAME_SITE).toLowerCase()
  const sameSite = SAME_SITE_VALUES.find((candidate) => candidate === rawValue)
  if (!sameSite) {
    throw new Error(`COOKIE_SAME_SITE must be one of: ${SAME_SITE_VALUES.join(', ')}`)
  }
  return sameSite
}
