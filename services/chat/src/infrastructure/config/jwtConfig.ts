import { readPublicKeyPem } from '../auth/AccessTokenVerifier.js'

const DEFAULT_JWT_ISSUER = 'auction-market-auth'
const DEFAULT_JWT_AUDIENCE = 'auction-market-app'

export type JwtConfig = {
  publicKeyPem: string
  issuer: string
  audience: string
}

export function readJwtConfig(env: NodeJS.ProcessEnv = process.env): JwtConfig {
  return {
    publicKeyPem: readPublicKeyPem(env),
    issuer: env.JWT_ISSUER ?? DEFAULT_JWT_ISSUER,
    audience: env.JWT_AUDIENCE ?? DEFAULT_JWT_AUDIENCE,
  }
}
