import type { Request } from 'express'
import { ValidationError } from '../errors/ItemsErrors.js'

export function readPathId(request: Request, paramName = 'id'): string {
  const id = request.params[paramName]
  if (typeof id !== 'string' || id.length === 0) {
    throw new ValidationError('Missing resource id')
  }
  return id
}
