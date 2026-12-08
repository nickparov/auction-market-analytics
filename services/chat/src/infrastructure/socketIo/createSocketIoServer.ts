import { createServer } from 'node:http'
import { Server } from 'socket.io'
import type { ChatUseCases } from '../../application/useCases/ChatUseCases.js'
import { registerListeners } from '../socket/registerListeners.js'
import { userRoomId } from '../socket/rooms/userRoom.js'
import type { AccessTokenVerifier } from '../auth/AccessTokenVerifier.js'
import { readAccessTokenFromHandshake } from '../auth/parseCookieHeader.js'

export type SocketIoServerBundle = {
  httpServer: ReturnType<typeof createServer>
  io: Server
}

export type SocketIoServerDependencies = {
  chatUseCases: ChatUseCases
  accessTokenVerifier: AccessTokenVerifier
  socketPath: string
}

/**
 * HTTP server + Socket.IO with JWT cookie handshake auth and user rooms.
 */
export function createSocketIoServer(
  dependencies: SocketIoServerDependencies,
): SocketIoServerBundle {
  const httpServer = createServer((_request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify({ status: 'ok' }))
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

  io.use(async (socket, next) => {
    try {
      const cookieHeader = socket.request.headers.cookie
      const accessToken = readAccessTokenFromHandshake(cookieHeader)
      if (!accessToken) {
        next(new Error('Unauthorized'))
        return
      }

      const claims = await dependencies.accessTokenVerifier.verify(accessToken)
      socket.data.userId = claims.userId
      socket.data.sessionId = claims.sessionId
      next()
    } catch {
      next(new Error('Unauthorized'))
    }
  })

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string
    void socket.join(userRoomId(userId))
  })

  registerListeners(io, dependencies.chatUseCases)

  return { httpServer, io }
}
