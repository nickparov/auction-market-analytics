import type { AuctionItemFields } from '../../domain/AuctionItem.js'
import { ValidationError } from '../../shared/errors/ItemsErrors.js'

// Normalize one auction dump row into AuctionItemFields.
// Only Name is required; numeric keys get 0 when omitted.

const NUMBER_FIELDS = [
  'Price',
  'TimeLeft',
  'Time',
  'Count',
  'MinimumBid',
  'MinimumIncrement',
  'Buyout',
  'CurrentBid',
] as const

export function parseAuctionItemFields(value: unknown): AuctionItemFields {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidationError('Each auction item must be an object')
  }

  const record = value as Record<string, unknown>
  const fields = {} as AuctionItemFields

  fields.Name = requireString(record, 'Name')

  // Dumps often omit or null optional keys; default instead of failing so batch upload stays resilient.
  for (const key of NUMBER_FIELDS) {
    fields[key] = readOptional(record, key, 0, isFiniteNumber, 'number')
  }

  return fields
}

// Required strings must be non-empty after trim so incomplete rows fail here
// and BatchProcessor can skip them instead of hitting Mongoose required checks.
function requireString(record: Record<string, unknown>, key: string): string {
  if (!isString(record[key])) {
    throw new ValidationError(`Field ${key} must be a string`)
  }
  const trimmed = record[key].trim()
  if (trimmed.length === 0) {
    throw new ValidationError(`Field ${key} must be a non-empty string`)
  }
  return trimmed
}

function readOptional<T>(
  record: Record<string, unknown>,
  key: string,
  defaultValue: T,
  isValid: (value: unknown) => value is T,
  typeLabel: string,
): T {
  const value = record[key]
  if (value === undefined || value === null) {
    return defaultValue
  }
  if (!isValid(value)) {
    throw new ValidationError(`Field ${key} must be a ${typeLabel}`)
  }
  return value
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}
