import type { Request } from 'express'
import type { SearchItemsInput } from '../../types/SearchItemsInput.js'

export class SearchItemsController {
  toInput(request: Request): SearchItemsInput {
    const query = typeof request.body?.query === 'string' ? request.body.query : ''
    const limit = typeof request.body?.limit === 'number' ? request.body.limit : undefined
    return { query, limit }
  }
}
