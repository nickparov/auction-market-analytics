import { useEffect, useRef } from 'react'
import { io, type Socket } from 'socket.io-client'
import { useAuth } from '../../../../shared/auth/context/AuthContext'
import { ITEMS_SOCKET_PATH, SOCKET_SERVER_URL } from '../../../../shared/socket/constants/socketServerUrl'
import type { AnalyticsReport } from '../../../../domain/items/AnalyticsReport'

type PeriodRoom = {
  catalogItemId: string
  from: string
  to: string
}

export function useAnalyticsReportRealtime(input: {
  catalogItemId: string | null
  fromIso: string | null
  toIso: string | null
  onReportUpdate: (report: AnalyticsReport) => void
}) {
  const { isAuthenticated, isLoading } = useAuth()
  const handlerRef = useRef(input.onReportUpdate)
  handlerRef.current = input.onReportUpdate
  const socketRef = useRef<Socket | null>(null)
  const joinedRef = useRef<PeriodRoom | null>(null)

  useEffect(() => {
    if (isLoading || !isAuthenticated) {
      socketRef.current?.disconnect()
      socketRef.current = null
      joinedRef.current = null
      return
    }

    const socket = io(SOCKET_SERVER_URL, {
      path: ITEMS_SOCKET_PATH,
      withCredentials: true,
    })
    socketRef.current = socket

    socket.on('analytics-report-status-update', (payload: AnalyticsReport) => {
      handlerRef.current(payload)
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
      joinedRef.current = null
    }
  }, [isAuthenticated, isLoading])

  useEffect(() => {
    const socket = socketRef.current
    if (!socket || !input.catalogItemId || !input.fromIso || !input.toIso) {
      return
    }

    const nextRoom: PeriodRoom = {
      catalogItemId: input.catalogItemId,
      from: input.fromIso,
      to: input.toIso,
    }
    const previous = joinedRef.current
    if (
      previous &&
      (previous.catalogItemId !== nextRoom.catalogItemId ||
        previous.from !== nextRoom.from ||
        previous.to !== nextRoom.to)
    ) {
      socket.emit('leave-analytics-report-period', previous)
    }

    socket.emit('join-analytics-report-period', nextRoom, () => {
      joinedRef.current = nextRoom
    })

    return () => {
      socket.emit('leave-analytics-report-period', nextRoom)
      if (
        joinedRef.current?.catalogItemId === nextRoom.catalogItemId &&
        joinedRef.current.from === nextRoom.from &&
        joinedRef.current.to === nextRoom.to
      ) {
        joinedRef.current = null
      }
    }
  }, [input.catalogItemId, input.fromIso, input.toIso, isAuthenticated, isLoading])
}
