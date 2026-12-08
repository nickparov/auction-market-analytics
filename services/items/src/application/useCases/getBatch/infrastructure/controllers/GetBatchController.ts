import type { Request } from 'express'
import type { AuthenticatedRequest } from '../../../../../infrastructure/http/requireAuth.js'
import { readPathId } from '../../../../../shared/http/readPathId.js'
import type { GetBatchInput } from '../../types/GetBatchInput.js'

export class GetBatchController {
  toInput(request: Request): GetBatchInput {
    return {
      userId: (request as AuthenticatedRequest).userId,
      batchId: readPathId(request),
    }
  }
}
