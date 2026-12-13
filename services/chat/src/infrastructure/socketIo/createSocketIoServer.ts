import { createServer } from 'node:http'
import { Server } from 'socket.io'
import type { ChatUseCases } from '../../application/useCases/ChatUseCases.js'
import { registerListeners } from '../socket/registerListeners.js'
import { userRoomId } from '../socket/rooms/userRoom.js'
import {
  applySocketAuth,
  type AccessTokenVerifier,
  type AuthCookieWriter,
  type AuthRefreshClient,
} from '@auction-market/auth-tools'
import {
  createPlainHttpMetrics,
  createServiceMetrics,
} from '@auction-market/metrics'

const SERVICE_NAME = 'chat'

export type SocketIoServerBundle = {
  httpServer: ReturnType<typeof createServer>
  io: Server
}

export type SocketIoServerDependencies = {
  chatUseCases: ChatUseCases
  verifier: AccessTokenVerifier
  refreshClient: AuthRefreshClient
  cookieWriter: AuthCookieWriter
  socketPath: string
}

/**
 * HTTP server + Socket.IO with JWT cookie handshake auth (and access refresh) and user rooms.
 */
export function createSocketIoServer(
  dependencies: SocketIoServerDependencies,
): SocketIoServerBundle {
  const metrics = createServiceMetrics(SERVICE_NAME)
  const httpMetrics = createPlainHttpMetrics(metrics, SERVICE_NAME)

  const httpServer = createServer((request, response) => {
    void httpMetrics.tryHandleMetrics(request, response).then((handled) => {
      if (handled) {
        return
      }
      const startedAtNs = process.hrtime.bigint()
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ status: 'ok' }))
      httpMetrics.observeRequest(request, response, 200, startedAtNs)
    })
  })

  const io = new Server(httpServer, {
    path: dependencies.socketPath.endsWith('/')
      ? `${dependencies.socketPath}socket.io`
      : `${dependencies.socketPath}/socket.io`,
    cors: {
      origin: true,
      credentials: true,
    },
  })

  applySocketAuth(io, {
    verifier: dependencies.verifier,
    refreshClient: dependencies.refreshClient,
    cookieWriter: dependencies.cookieWriter,
  })

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string
    void socket.join(userRoomId(userId))
  })

  registerListeners(io, dependencies.chatUseCases)

  return { httpServer, io }
}
