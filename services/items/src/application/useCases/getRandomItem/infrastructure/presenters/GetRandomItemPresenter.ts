import type { Response } from 'express'
import type { GetRandomItemOutput } from '../../types/GetRandomItemOutput.js'

export class GetRandomItemPresenter {
  present(response: Response, output: GetRandomItemOutput): void {
    response.json(output)
  }
}
