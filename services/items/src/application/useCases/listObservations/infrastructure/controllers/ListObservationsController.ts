import type { Request } from 'express'
import { ValidationError } from '../../../../../shared/errors/ItemsErrors.js'
import { parseLimit, parseOffset } from '../../../../../shared/http/parsePagination.js'
import { readPathId } from '../../../../../shared/http/readPathId.js'
import type { ListObservationsInput } from '../../types/ListObservationsInput.js'

const DEFAULT_LIMIT = 10
const MAX_LIMIT = 500

export class ListObservationsController {
  toInput(request: Request): ListObservationsInput {
    const from =
      typeof request.query.from === 'string' && request.query.from.length > 0
        ? new Date(request.query.from)
        : undefined
    const to =
      typeof request.query.to === 'string' && request.query.to.length > 0
        ? new Date(request.query.to)
        : undefined

    if (from && Number.isNaN(from.getTime())) {
      throw new ValidationError('Invalid from date')
    }
    if (to && Number.isNaN(to.getTime())) {
      throw new ValidationError('Invalid to date')
    }

    return {
      catalogItemId: readPathId(request),
      offset: parseOffset(request.query.offset, 0),
      limit: parseLimit(request.query.limit, DEFAULT_LIMIT, MAX_LIMIT),
      from,
      to,
    }
  }
}
