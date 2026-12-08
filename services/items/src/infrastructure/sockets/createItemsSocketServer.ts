import type { Server as HttpServer } from 'node:http'
import { Server } from 'socket.io'
import { analyticsReportPeriodRoom } from '@auction-market/items-core'
import type { AccessTokenVerifier } from '../auth/AccessTokenVerifier.js'
import { readAccessTokenFromHandshake } from '../auth/parseCookieHeader.js'

function normalizeIso(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) {
    return null
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date.toISOString()
}

export function createItemsSocketServer(
  httpServer: HttpServer,
  options: {
    socketPath: string
    accessTokenVerifier: AccessTokenVerifier
  },
): Server {
  const path = options.socketPath.endsWith('/')
    ? `${options.socketPath}socket.io`
    : `${options.socketPath}/socket.io`

  const io = new Server(httpServer, {
    path,
    cors: {
      origin: true,
      credentials: true,
    },
  })

  io.use(async (socket, next) => {
    try {
      const accessToken = readAccessTokenFromHandshake(socket.request.headers.cookie)
      if (!accessToken) {
        next(new Error('Unauthorized'))
        return
      }
      const claims = await options.accessTokenVerifier.verify(accessToken)
      socket.data.userId = claims.userId
      next()
    } catch {
      next(new Error('Unauthorized'))
    }
  })

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string
    void socket.join(`user:${userId}`)

    socket.on(
      'join-analytics-report-period',
      (payload: { catalogItemId?: string; from?: string; to?: string }, ack?) => {
        const catalogItemId =
          typeof payload?.catalogItemId === 'string' ? payload.catalogItemId.trim() : ''
        const from = normalizeIso(payload?.from)
        const to = normalizeIso(payload?.to)
        if (!catalogItemId || !from || !to) {
          if (typeof ack === 'function') {
            ack({ ok: false, error: 'Invalid period' })
          }
          return
        }
        const room = analyticsReportPeriodRoom(catalogItemId, from, to)
        void socket.join(room)
        if (typeof ack === 'function') {
          ack({ ok: true, room })
        }
      },
    )

    socket.on(
      'leave-analytics-report-period',
      (payload: { catalogItemId?: string; from?: string; to?: string }, ack?) => {
        const catalogItemId =
          typeof payload?.catalogItemId === 'string' ? payload.catalogItemId.trim() : ''
        const from = normalizeIso(payload?.from)
        const to = normalizeIso(payload?.to)
        if (!catalogItemId || !from || !to) {
          if (typeof ack === 'function') {
            ack({ ok: false, error: 'Invalid period' })
          }
          return
        }
        const room = analyticsReportPeriodRoom(catalogItemId, from, to)
        void socket.leave(room)
        if (typeof ack === 'function') {
          ack({ ok: true, room })
        }
      },
    )
  })

  return io
}
