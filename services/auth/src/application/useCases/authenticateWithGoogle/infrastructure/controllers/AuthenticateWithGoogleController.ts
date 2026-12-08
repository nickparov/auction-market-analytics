import type { Request } from 'express'
import { BadRequestError } from '../../../../../shared/http/forwardAuthError.js'
import type { AuthenticateWithGoogleInput } from '../../types/AuthenticateWithGoogleInput.js'

export class AuthenticateWithGoogleController {
  toInput(request: Request): AuthenticateWithGoogleInput {
    const idToken: unknown = request.body?.idToken
    if (typeof idToken !== 'string' || idToken.length === 0) {
      throw new BadRequestError('idToken is required')
    }
    return { idToken }
  }
}
