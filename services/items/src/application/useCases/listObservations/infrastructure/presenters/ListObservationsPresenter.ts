import type { Response } from 'express'
import type { ListObservationsOutput } from '../../types/ListObservationsOutput.js'

export class ListObservationsPresenter {
  present(response: Response, output: ListObservationsOutput): void {
    response.json(output)
  }
}
