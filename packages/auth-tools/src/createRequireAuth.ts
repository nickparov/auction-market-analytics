import type { NextFunction, Request, RequestHandler, Response } from 'express'
import type { AccessTokenVerifier } from './AccessTokenVerifier.js'
import type { AuthCookieWriter } from './AuthCookieWriter.js'
import type { AuthRefreshClient } from './AuthRefreshClient.js'
import { authenticateCredentials } from './authenticateCredentials.js'
import {
  readAccessTokenFromCookies,
  readRefreshTokenFromCookies,
} from './parseCookieHeader.js'
import { UnauthorizedError } from './UnauthorizedError.js'

export type AuthenticatedRequest = Request & {
  userId: string
  sessionId: string
}

export type RequireAuthDeps = {
  verifier: AccessTokenVerifier
  refreshClient: AuthRefreshClient
  cookieWriter: AuthCookieWriter
}

export function createRequireAuth(deps: RequireAuthDeps): RequestHandler {
  return async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const cookies = request.cookies as Record<string, string> | undefined
      const claims = await authenticateCredentials({
        accessToken: readAccessTokenFromCookies(cookies),
        refreshToken: readRefreshTokenFromCookies(cookies),
        verifier: deps.verifier,
        refreshClient: deps.refreshClient,
        onTokensRotated: (tokens) => {
          deps.cookieWriter.applyToExpressResponse(response, tokens)
        },
      })

      ;(request as AuthenticatedRequest).userId = claims.userId
      ;(request as AuthenticatedRequest).sessionId = claims.sessionId
      next()
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        response.status(401).json({ error: 'Unauthorized' })
        return
      }
      response.status(401).json({ error: 'Unauthorized' })
    }
  }
}
