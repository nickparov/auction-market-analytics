import type { BatchStatus } from '@auction-market/items-core'

export type UploadBatchOutput = {
  batchId: string
  status: BatchStatus
}
