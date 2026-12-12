import type { IncomingMessage } from 'node:http'
import type { Server, Socket } from 'socket.io'
import type { AccessTokenVerifier } from './AccessTokenVerifier.js'
import type { AuthCookieWriter } from './AuthCookieWriter.js'
import type { AuthRefreshClient } from './AuthRefreshClient.js'
import { authenticateCredentials } from './authenticateCredentials.js'
import {
  readAccessTokenFromHandshake,
  readRefreshTokenFromHandshake,
} from './parseCookieHeader.js'
import { UnauthorizedError } from './UnauthorizedError.js'

const PENDING_SET_COOKIES = Symbol('authToolsPendingSetCookies')

type RequestWithPendingCookies = IncomingMessage & {
  [PENDING_SET_COOKIES]?: string[]
}

export type SocketAuthDeps = {
  verifier: AccessTokenVerifier
  refreshClient: AuthRefreshClient
  cookieWriter: AuthCookieWriter
}

// Socket.IO handshake auth with optional access-token refresh and Set-Cookie on the handshake.
export function applySocketAuth(io: Server, deps: SocketAuthDeps): void {
  const appendPendingCookies = (headers: Record<string, string | string[]>, request: IncomingMessage) => {
    const pending = (request as RequestWithPendingCookies)[PENDING_SET_COOKIES]
    if (!pending || pending.length === 0) {
      return
    }
    const existing = headers['set-cookie']
    if (!existing) {
      headers['set-cookie'] = pending
      return
    }
    const existingList = Array.isArray(existing) ? existing : [existing]
    headers['set-cookie'] = [...existingList, ...pending]
  }

  io.engine.on('initial_headers', appendPendingCookies)
  io.engine.on('headers', appendPendingCookies)

  io.use(async (socket, next) => {
    try {
      const cookieHeader = socket.request.headers.cookie
      const claims = await authenticateCredentials({
        accessToken: readAccessTokenFromHandshake(cookieHeader),
        refreshToken: readRefreshTokenFromHandshake(cookieHeader),
        verifier: deps.verifier,
        refreshClient: deps.refreshClient,
        onTokensRotated: (tokens) => {
          ;(socket.request as RequestWithPendingCookies)[PENDING_SET_COOKIES] =
            deps.cookieWriter.toSetCookieHeaders(tokens)
        },
      })

      socket.data.userId = claims.userId
      socket.data.sessionId = claims.sessionId
      next()
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        next(new Error('Unauthorized'))
        return
      }
      next(new Error('Unauthorized'))
    }
  })
}

export type AuthenticatedSocketData = {
  userId: string
  sessionId: string
}

export function getSocketUserId(socket: Socket): string {
  return socket.data.userId as string
}
