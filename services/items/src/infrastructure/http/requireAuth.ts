import type { NextFunction, Request, RequestHandler, Response } from 'express'
import type { AccessTokenVerifier } from '../auth/AccessTokenVerifier.js'

export type AuthenticatedRequest = Request & {
  userId: string
  sessionId: string
}

export function createRequireAuth(verifier: AccessTokenVerifier): RequestHandler {
  return async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const accessToken = request.cookies?.access_token
      if (typeof accessToken !== 'string' || accessToken.length === 0) {
        response.status(401).json({ error: 'Unauthorized' })
        return
      }

      const claims = await verifier.verify(accessToken)
      ;(request as AuthenticatedRequest).userId = claims.userId
      ;(request as AuthenticatedRequest).sessionId = claims.sessionId
      next()
    } catch {
      response.status(401).json({ error: 'Unauthorized' })
    }
  }
}
