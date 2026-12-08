import type { Request } from 'express'
import { InvalidAccessTokenError } from '../../../../../domain/errors/AuthErrors.js'
import type { IAuthCookieJar } from '../../../../../infrastructure/http/IAuthCookieJar.js'
import type { GetCurrentUserInput } from '../../types/GetCurrentUserInput.js'

export class GetCurrentUserController {
  constructor(private readonly cookieJar: IAuthCookieJar) {}

  toInput(request: Request): GetCurrentUserInput {
    const accessToken = this.cookieJar.readAccessToken(request)
    if (!accessToken) {
      throw new InvalidAccessTokenError('Missing access token')
    }
    return { accessToken }
  }
}
