import type { Request } from 'express'
import type { AuthenticatedRequest } from '../../../../../infrastructure/http/requireAuth.js'
import type { ListBatchesInput } from '../../types/ListBatchesInput.js'

export class ListBatchesController {
  toInput(request: Request): ListBatchesInput {
    return {
      userId: (request as AuthenticatedRequest).userId,
      offset: Number(request.query.offset ?? 0),
      limit: Number(request.query.limit ?? 10),
    }
  }
}
