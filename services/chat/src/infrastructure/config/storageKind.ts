const STORAGE_KINDS = ['memory', 'mongo'] as const
const DEFAULT_STORAGE_KIND: StorageKind = 'mongo'

export type StorageKind = (typeof STORAGE_KINDS)[number]

export function readStorageKind(): StorageKind {
  const rawStorageKind = process.env.STORAGE

  if (rawStorageKind === undefined) {
    return DEFAULT_STORAGE_KIND
  }

  if (!isStorageKind(rawStorageKind)) {
    throw new Error(
      `STORAGE must be one of ${STORAGE_KINDS.join(', ')}, received: ${rawStorageKind}`,
    )
  }

  return rawStorageKind
}

function isStorageKind(value: string): value is StorageKind {
  return (STORAGE_KINDS as readonly string[]).includes(value)
}
