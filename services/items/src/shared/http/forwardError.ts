import type { Response } from 'express'
import {
  ForbiddenError,
  NotFoundError,
  PayloadTooLargeError,
  UnsupportedMediaTypeError,
  ValidationError,
} from '../errors/ItemsErrors.js'

export function forwardError(response: Response, error: unknown): void {
  if (error instanceof ValidationError) {
    response.status(400).json({ error: error.message })
    return
  }
  if (error instanceof UnsupportedMediaTypeError) {
    response.status(415).json({ error: error.message })
    return
  }
  if (error instanceof PayloadTooLargeError) {
    response.status(413).json({ error: error.message })
    return
  }
  if (error instanceof ForbiddenError) {
    response.status(403).json({ error: error.message })
    return
  }
  if (error instanceof NotFoundError) {
    response.status(404).json({ error: error.message })
    return
  }
  console.error('unexpected items error', error)
  response.status(500).json({ error: 'Internal server error' })
}
