import type { Response } from 'express'
import {
  InvalidAccessTokenError,
  InvalidGoogleTokenError,
  InvalidRefreshTokenError,
  UserNotFoundError,
} from '../../domain/errors/AuthErrors.js'

export class BadRequestError extends Error {}

export function forwardAuthError(response: Response, error: unknown): void {
  if (error instanceof BadRequestError) {
    response.status(400).json({ error: error.message })
    return
  }

  if (
    error instanceof InvalidGoogleTokenError ||
    error instanceof InvalidAccessTokenError ||
    error instanceof InvalidRefreshTokenError ||
    error instanceof UserNotFoundError
  ) {
    response.status(401).json({ error: error.message })
    return
  }

  console.error('unexpected auth error', error)
  response.status(500).json({ error: 'Internal server error' })
}
