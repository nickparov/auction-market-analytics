import type { Response } from 'express'

const ACCESS_TOKEN_COOKIE = 'access_token'
const REFRESH_TOKEN_COOKIE = 'refresh_token'
const COOKIE_PATH = '/'

export type CookieSameSite = 'lax' | 'strict' | 'none'

export type IssuedTokens = {
  accessToken: string
  refreshToken: string
}

export type AuthCookieWriterSettings = {
  secure: boolean
  sameSite: CookieSameSite
  accessTokenTtlSeconds: number
  refreshTokenTtlSeconds: number
}

type CookieSerializeOptions = {
  httpOnly: boolean
  secure: boolean
  sameSite: CookieSameSite
  path: string
  maxAge: number
}

// Builds browser-facing auth cookies so services match auth's AuthCookieJar attributes.
export class AuthCookieWriter {
  constructor(private readonly settings: AuthCookieWriterSettings) {}

  applyToExpressResponse(response: Response, tokens: IssuedTokens): void {
    for (const header of this.toSetCookieHeaders(tokens)) {
      response.append('Set-Cookie', header)
    }
  }

  toSetCookieHeaders(tokens: IssuedTokens): string[] {
    return [
      serializeCookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, this.optionsExpiringIn(this.settings.accessTokenTtlSeconds)),
      serializeCookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, this.optionsExpiringIn(this.settings.refreshTokenTtlSeconds)),
    ]
  }

  private optionsExpiringIn(ttlSeconds: number): CookieSerializeOptions {
    return {
      ...this.baseOptions(),
      maxAge: ttlSeconds,
    }
  }

  private baseOptions() {
    return {
      httpOnly: true,
      secure: this.settings.secure,
      sameSite: this.settings.sameSite,
      path: COOKIE_PATH,
    }
  }
}

function serializeCookie(name: string, value: string, options: CookieSerializeOptions): string {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${options.path}`, `Max-Age=${options.maxAge}`]
  if (options.httpOnly) {
    parts.push('HttpOnly')
  }
  if (options.secure) {
    parts.push('Secure')
  }
  const sameSite =
    options.sameSite === 'none' ? 'None' : options.sameSite === 'strict' ? 'Strict' : 'Lax'
  parts.push(`SameSite=${sameSite}`)
  return parts.join('; ')
}
