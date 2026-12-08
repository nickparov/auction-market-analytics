import type { Request } from 'express'
import {
  UnsupportedMediaTypeError,
  ValidationError,
} from '../../../../../shared/errors/ItemsErrors.js'
import type { AuthenticatedRequest } from '../../../../../infrastructure/http/requireAuth.js'
import type { UploadBatchInput } from '../../types/UploadBatchInput.js'

export class UploadBatchController {
  toInput(request: Request): UploadBatchInput {
    const userId = (request as AuthenticatedRequest).userId
    const file = request.file
    if (!file) {
      throw new ValidationError('Missing file')
    }
    if (!file.originalname.toLowerCase().endsWith('.json')) {
      throw new UnsupportedMediaTypeError('Only .json files are accepted')
    }

    const idempotencyKey =
      (typeof request.body?.idempotencyKey === 'string' && request.body.idempotencyKey.trim()) ||
      (typeof request.headers['idempotency-key'] === 'string' &&
        request.headers['idempotency-key'].trim()) ||
      ''
    if (!idempotencyKey) {
      throw new ValidationError('Missing idempotencyKey')
    }

    return { userId, stagedFilePath: file.path, idempotencyKey }
  }
}
