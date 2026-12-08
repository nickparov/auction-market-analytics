import type { Request } from 'express'
import { InvalidRefreshTokenError } from '../../../../../domain/errors/AuthErrors.js'
import type { IAuthCookieJar } from '../../../../../infrastructure/http/IAuthCookieJar.js'
import type { RefreshSessionInput } from '../../types/RefreshSessionInput.js'

export class RefreshSessionController {
  constructor(private readonly cookieJar: IAuthCookieJar) {}

  toInput(request: Request): RefreshSessionInput {
    const refreshToken = this.cookieJar.readRefreshToken(request)
    if (!refreshToken) {
      throw new InvalidRefreshTokenError('Missing refresh token')
    }
    return { refreshToken }
  }
}
