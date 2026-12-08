import type { Request } from 'express'
import type { IAuthCookieJar } from '../../../../../infrastructure/http/IAuthCookieJar.js'
import type { LogoutUserInput } from '../../types/LogoutUserInput.js'

export class LogoutUserController {
  constructor(private readonly cookieJar: IAuthCookieJar) {}

  toInput(request: Request): LogoutUserInput {
    return { refreshToken: this.cookieJar.readRefreshToken(request) }
  }
}
