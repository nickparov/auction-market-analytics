import { Router } from 'express'
import {
  AuthenticateWithGoogle,
  AuthenticateWithGoogleController,
  AuthenticateWithGooglePresenter,
} from '../../application/useCases/authenticateWithGoogle/index.js'
import {
  GetCurrentUser,
  GetCurrentUserController,
  GetCurrentUserPresenter,
} from '../../application/useCases/getCurrentUser/index.js'
import {
  LogoutUser,
  LogoutUserController,
  LogoutUserPresenter,
} from '../../application/useCases/logoutUser/index.js'
import {
  RefreshSession,
  RefreshSessionController,
  RefreshSessionPresenter,
} from '../../application/useCases/refreshSession/index.js'
import { forwardAuthError } from '../../shared/http/forwardAuthError.js'
import type { IAuthCookieJar } from './IAuthCookieJar.js'

export type AuthRouteUseCases = {
  authenticateWithGoogle: AuthenticateWithGoogle
  getCurrentUser: GetCurrentUser
  refreshSession: RefreshSession
  logoutUser: LogoutUser
}

// Wire auth HTTP endpoints: Controller.toInput → UseCase.execute → Presenter.present.
export function createAuthRoutes(
  useCases: AuthRouteUseCases,
  cookieJar: IAuthCookieJar,
): Router {
  const router = Router()

  const authenticateController = new AuthenticateWithGoogleController()
  const authenticatePresenter = new AuthenticateWithGooglePresenter()
  const getCurrentUserController = new GetCurrentUserController(cookieJar)
  const getCurrentUserPresenter = new GetCurrentUserPresenter()
  const refreshController = new RefreshSessionController(cookieJar)
  const refreshPresenter = new RefreshSessionPresenter()
  const logoutController = new LogoutUserController(cookieJar)
  const logoutPresenter = new LogoutUserPresenter()

  router.post('/v1/auth/google', async (request, response) => {
    try {
      const input = authenticateController.toInput(request)
      const session = await useCases.authenticateWithGoogle.execute(input.idToken)
      cookieJar.setTokens(response, session.tokens)
      response.json(authenticatePresenter.present(session))
    } catch (error) {
      forwardAuthError(response, error)
    }
  })

  router.get('/v1/auth/me', async (request, response) => {
    try {
      const input = getCurrentUserController.toInput(request)
      const user = await useCases.getCurrentUser.execute(input.accessToken)
      response.json(getCurrentUserPresenter.present(user))
    } catch (error) {
      forwardAuthError(response, error)
    }
  })

  router.post('/v1/auth/refresh', async (request, response) => {
    try {
      const input = refreshController.toInput(request)
      const session = await useCases.refreshSession.execute(input.refreshToken)
      cookieJar.setTokens(response, session.tokens)
      response.json(refreshPresenter.present(session))
    } catch (error) {
      forwardAuthError(response, error)
    }
  })

  router.post('/v1/auth/logout', async (request, response) => {
    try {
      const input = logoutController.toInput(request)
      if (input.refreshToken) {
        await useCases.logoutUser.execute(input.refreshToken)
      }
      cookieJar.clearTokens(response)
      logoutPresenter.present()
      response.status(204).end()
    } catch (error) {
      forwardAuthError(response, error)
    }
  })

  return router
}
