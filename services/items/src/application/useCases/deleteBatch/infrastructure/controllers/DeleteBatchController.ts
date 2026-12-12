import type { Request } from 'express'
import type { AuthenticatedRequest } from '@auction-market/auth-tools'
import { readPathId } from '../../../../../shared/http/readPathId.js'
import type { DeleteBatchInput } from '../../types/DeleteBatchInput.js'

export class DeleteBatchController {
  toInput(request: Request): DeleteBatchInput {
    return {
      userId: (request as AuthenticatedRequest).userId,
      batchId: readPathId(request),
    }
  }
}
