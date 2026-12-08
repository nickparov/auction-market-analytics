import { ValidationError } from '../errors/ItemsErrors.js'

export function parseOffset(raw: unknown, fallback = 0): number {
  const value = typeof raw === 'number' ? raw : Number(raw ?? fallback)
  const offset = Number.isFinite(value) ? value : fallback
  if (offset < 0) {
    throw new ValidationError('offset must be nonnegative')
  }
  return offset
}

export function parseLimit(raw: unknown, fallback: number, max: number): number {
  const value = typeof raw === 'number' ? raw : Number(raw ?? fallback)
  const limit = Number.isFinite(value) ? value : fallback
  if (limit < 1 || limit > max) {
    throw new ValidationError(`limit must be between 1 and ${max}`)
  }
  return limit
}
