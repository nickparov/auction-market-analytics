import type { CookieOptions, Request, Response } from 'express'
import type { IssuedTokens } from '../../application/ports/IssuedTokens.js'
import type { IAuthCookieJar } from '../http/IAuthCookieJar.js'
import type { CookieSameSite } from '../config/AppConfig.js'

const ACCESS_TOKEN_COOKIE_NAME = 'access_token'
const REFRESH_TOKEN_COOKIE_NAME = 'refresh_token'
const COOKIE_PATH = '/'
const MILLISECONDS_PER_SECOND = 1000

export interface AuthCookieJarSettings {
  readonly secure: boolean
  readonly sameSite: CookieSameSite
  readonly accessTokenTtlSeconds: number
  readonly refreshTokenTtlSeconds: number
}

export class AuthCookieJar implements IAuthCookieJar {
  constructor(private readonly settings: AuthCookieJarSettings) {}

  setTokens(response: Response, tokens: IssuedTokens): void {
    response.cookie(
      ACCESS_TOKEN_COOKIE_NAME,
      tokens.accessToken,
      this.optionsExpiringIn(this.settings.accessTokenTtlSeconds),
    )
    response.cookie(
      REFRESH_TOKEN_COOKIE_NAME,
      tokens.refreshToken,
      this.optionsExpiringIn(this.settings.refreshTokenTtlSeconds),
    )
  }

  clearTokens(response: Response): void {
    response.clearCookie(ACCESS_TOKEN_COOKIE_NAME, this.baseOptions())
    response.clearCookie(REFRESH_TOKEN_COOKIE_NAME, this.baseOptions())
  }

  readAccessToken(request: Request): string | undefined {
    return this.readCookie(request, ACCESS_TOKEN_COOKIE_NAME)
  }

  readRefreshToken(request: Request): string | undefined {
    return this.readCookie(request, REFRESH_TOKEN_COOKIE_NAME)
  }

  private readCookie(request: Request, name: string): string | undefined {
    const value: unknown = request.cookies?.[name]
    return typeof value === 'string' && value.length > 0 ? value : undefined
  }

  private optionsExpiringIn(ttlSeconds: number): CookieOptions {
    return { ...this.baseOptions(), maxAge: ttlSeconds * MILLISECONDS_PER_SECOND }
  }

  private baseOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.settings.secure,
      sameSite: this.settings.sameSite,
      path: COOKIE_PATH,
    }
  }
}
