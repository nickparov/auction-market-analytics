export type CookieSameSite = 'lax' | 'strict' | 'none'

export interface AppConfig {
  readonly port: number
  readonly trustProxy: boolean
  readonly mongo: {
    readonly url: string
    readonly dbName: string
  }
  readonly googleClientId: string
  readonly jwt: {
    readonly privateKeyPem: string
    readonly publicKeyPem: string
    readonly issuer: string
    readonly audience: string
    readonly accessTokenTtlSeconds: number
    readonly refreshTokenTtlSeconds: number
  }
  readonly cookies: {
    readonly secure: boolean
    readonly sameSite: CookieSameSite
  }
  readonly internalServiceSecret: string
}
