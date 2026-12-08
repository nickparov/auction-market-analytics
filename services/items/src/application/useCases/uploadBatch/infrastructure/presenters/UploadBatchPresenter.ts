import type { Response } from 'express'
import type { UploadBatchOutput } from '../../types/UploadBatchOutput.js'

export class UploadBatchPresenter {
  present(response: Response, output: UploadBatchOutput): void {
    response.status(202).json(output)
  }
}
