import { createHash } from 'node:crypto'

// Stable checksum of the observation set used as analytics input (sorted fingerprints).
export function computeObservationsHash(fingerprints: string[]): string {
  const normalized = [...fingerprints].sort()
  return createHash('sha256').update(normalized.join('\n')).digest('hex')
}
