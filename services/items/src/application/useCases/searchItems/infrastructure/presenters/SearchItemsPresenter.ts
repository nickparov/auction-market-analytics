import type { Response } from 'express'
import type { SearchItemsOutput } from '../../types/SearchItemsOutput.js'

export class SearchItemsPresenter {
  present(response: Response, output: SearchItemsOutput): void {
    response.json(output)
  }
}
