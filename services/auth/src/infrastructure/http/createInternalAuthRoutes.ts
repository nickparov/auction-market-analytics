import { Router, type RequestHandler } from 'express'
import type { RefreshSession } from '../../application/useCases/refreshSession/index.js'
import { RefreshSessionController } from '../../application/useCases/refreshSession/infrastructure/controllers/RefreshSessionController.js'
import { forwardAuthError } from '../../shared/http/forwardAuthError.js'
import type { IAuthCookieJar } from './IAuthCookieJar.js'

export const INTERNAL_SERVICE_HEADER = 'x-internal-service'

export type InternalAuthRouteDeps = {
  refreshSession: RefreshSession
  cookieJar: IAuthCookieJar
  internalServiceSecret: string
}

// Docker-network-only refresh for items/chat: returns tokens in JSON (not nginx-exposed).
export function createInternalAuthRoutes(deps: InternalAuthRouteDeps): Router {
  const router = Router()
  const refreshController = new RefreshSessionController(deps.cookieJar)

  router.post(
    '/internal/v1/auth/refresh',
    requireInternalServiceSecret(deps.internalServiceSecret),
    async (request, response) => {
      try {
        const input = refreshController.toInput(request)
        const session = await deps.refreshSession.execute(input.refreshToken)
        deps.cookieJar.setTokens(response, session.tokens)
        response.json({
          accessToken: session.tokens.accessToken,
          refreshToken: session.tokens.refreshToken,
        })
      } catch (error) {
        forwardAuthError(response, error)
      }
    },
  )

  return router
}

function requireInternalServiceSecret(expectedSecret: string): RequestHandler {
  return (request, response, next) => {
    const provided = request.header(INTERNAL_SERVICE_HEADER)
    if (!provided || provided !== expectedSecret) {
      response.status(401).json({ error: 'Unauthorized' })
      return
    }
    next()
  }
}
