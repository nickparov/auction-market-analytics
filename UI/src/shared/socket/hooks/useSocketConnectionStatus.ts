import { useEffect, useState } from 'react'
import type { Socket } from 'socket.io-client'

export type SocketConnectionStatus = {
  isConnected: boolean
  isReconnecting: boolean
}

/**
 * Reconnection events are emitted by the underlying Manager (`socket.io`),
 * not by the namespace socket itself.
 */
export function useSocketConnectionStatus(socket: Socket | null): SocketConnectionStatus {
  const [isConnected, setIsConnected] = useState(socket?.connected ?? false)
  const [isReconnecting, setIsReconnecting] = useState(false)

  useEffect(() => {
    if (!socket) return

    const manager = socket.io

    const handleConnect = () => {
      setIsConnected(true)
      setIsReconnecting(false)
    }

    const handleDisconnect = () => {
      setIsConnected(false)
    }

    const handleReconnectAttempt = () => {
      setIsReconnecting(true)
    }

    const handleReconnectFailed = () => {
      setIsReconnecting(false)
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    manager.on('reconnect_attempt', handleReconnectAttempt)
    manager.on('reconnect_failed', handleReconnectFailed)

    setIsConnected(socket.connected)

    return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      manager.off('reconnect_attempt', handleReconnectAttempt)
      manager.off('reconnect_failed', handleReconnectFailed)
    }
  }, [socket])

  return { isConnected, isReconnecting }
}
