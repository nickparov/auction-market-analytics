import { readPublicKeyPem, type CookieSameSite } from '@auction-market/auth-tools'

const DEFAULT_JWT_ISSUER = 'auction-market-auth'
const DEFAULT_JWT_AUDIENCE = 'auction-market-app'
const DEFAULT_AUTH_BASE_URL = 'http://auth:3002'
const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 900
const DEFAULT_REFRESH_TOKEN_TTL_SECONDS = 2592000
const DEFAULT_COOKIE_SAME_SITE: CookieSameSite = 'lax'
const SAME_SITE_VALUES: readonly CookieSameSite[] = ['lax', 'strict', 'none']

export type AuthEdgeConfig = {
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

export function readAuthEdgeConfig(env: NodeJS.ProcessEnv = process.env): AuthEdgeConfig {
  const internalServiceSecret = env.INTERNAL_SERVICE_SECRET
  if (!internalServiceSecret) {
    throw new Error('Missing required environment variable INTERNAL_SERVICE_SECRET')
  }

  return {
    jwt: {
      publicKeyPem: readPublicKeyPem(env),
      issuer: env.JWT_ISSUER ?? DEFAULT_JWT_ISSUER,
      audience: env.JWT_AUDIENCE ?? DEFAULT_JWT_AUDIENCE,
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
