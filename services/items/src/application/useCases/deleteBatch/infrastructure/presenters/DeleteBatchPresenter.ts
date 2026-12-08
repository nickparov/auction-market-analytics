import type { Response } from 'express'

export class DeleteBatchPresenter {
  present(response: Response): void {
    response.status(202).end()
  }
}
