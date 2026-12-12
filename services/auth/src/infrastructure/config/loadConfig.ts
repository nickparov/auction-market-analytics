import { readFileSync } from 'node:fs'
import type { AppConfig, CookieSameSite } from './AppConfig.js'

const DEFAULT_PORT = 3002
const DEFAULT_MONGO_DB_NAME = 'auth'
const DEFAULT_JWT_ISSUER = 'auction-market-auth'
const DEFAULT_JWT_AUDIENCE = 'auction-market-app'
const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 900
const DEFAULT_REFRESH_TOKEN_TTL_SECONDS = 2592000
const DEFAULT_COOKIE_SAME_SITE: CookieSameSite = 'lax'
const SAME_SITE_VALUES: readonly CookieSameSite[] = ['lax', 'strict', 'none']

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: readPositiveInteger(env, 'PORT', DEFAULT_PORT),
    trustProxy: readBoolean(env, 'TRUST_PROXY', false),
    mongo: {
      url: readRequired(env, 'MONGO_URL'),
      dbName: env.MONGO_DB_NAME ?? DEFAULT_MONGO_DB_NAME,
    },
    googleClientId: readRequired(env, 'GOOGLE_CLIENT_ID'),
    jwt: {
      privateKeyPem: readPem(env, 'JWT_PRIVATE_KEY'),
      publicKeyPem: readPem(env, 'JWT_PUBLIC_KEY'),
      issuer: env.JWT_ISSUER ?? DEFAULT_JWT_ISSUER,
      audience: env.JWT_AUDIENCE ?? DEFAULT_JWT_AUDIENCE,
      accessTokenTtlSeconds: readPositiveInteger(env, 'ACCESS_TOKEN_TTL_SECONDS', DEFAULT_ACCESS_TOKEN_TTL_SECONDS),
      refreshTokenTtlSeconds: readPositiveInteger(env, 'REFRESH_TOKEN_TTL_SECONDS', DEFAULT_REFRESH_TOKEN_TTL_SECONDS),
    },
    cookies: {
      secure: readBoolean(env, 'COOKIE_SECURE', false),
      sameSite: readSameSite(env),
    },
    internalServiceSecret: readRequired(env, 'INTERNAL_SERVICE_SECRET'),
  }
}

function readRequired(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`)
  }
  return value
}

function readPositiveInteger(env: NodeJS.ProcessEnv, name: string, defaultValue: number): number {
  const rawValue = env[name]
  if (rawValue === undefined || rawValue === '') {
    return defaultValue
  }

  const value = Number(rawValue)
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Environment variable ${name} must be a positive integer`)
  }
  return value
}

function readBoolean(env: NodeJS.ProcessEnv, name: string, defaultValue: boolean): boolean {
  const rawValue = env[name]
  if (rawValue === undefined || rawValue === '') {
    return defaultValue
  }
  return rawValue.toLowerCase() === 'true'
}

function readSameSite(env: NodeJS.ProcessEnv): CookieSameSite {
  const rawValue = (env.COOKIE_SAME_SITE ?? DEFAULT_COOKIE_SAME_SITE).toLowerCase()
  const sameSite = SAME_SITE_VALUES.find((candidate) => candidate === rawValue)
  if (!sameSite) {
    throw new Error(`COOKIE_SAME_SITE must be one of: ${SAME_SITE_VALUES.join(', ')}`)
  }
  return sameSite
}

function readPem(env: NodeJS.ProcessEnv, inlineVariableName: string): string {
  const pathVariableName = `${inlineVariableName}_PATH`
  const keyPath = env[pathVariableName]
  if (keyPath) {
    return readFileSync(keyPath, 'utf8')
  }

  const inlineKey = env[inlineVariableName]
  if (inlineKey) {
    return inlineKey.replace(/\\n/g, '\n')
  }

  throw new Error(`Set either ${pathVariableName} or ${inlineVariableName}`)
}
