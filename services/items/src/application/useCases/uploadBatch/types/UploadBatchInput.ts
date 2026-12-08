export type UploadBatchInput = {
  userId: string
  stagedFilePath: string
  idempotencyKey: string
}
