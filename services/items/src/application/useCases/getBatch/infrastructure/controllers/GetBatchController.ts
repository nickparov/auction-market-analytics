import type { Request } from 'express'
import type { AuthenticatedRequest } from '@auction-market/auth-tools'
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
