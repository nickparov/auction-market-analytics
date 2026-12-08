import type { Request, Response } from 'express'
import type { IssuedTokens } from '../../application/ports/IssuedTokens.js'

export interface IAuthCookieJar {
  setTokens(response: Response, tokens: IssuedTokens): void
  clearTokens(response: Response): void
  readAccessToken(request: Request): string | undefined
  readRefreshToken(request: Request): string | undefined
}
