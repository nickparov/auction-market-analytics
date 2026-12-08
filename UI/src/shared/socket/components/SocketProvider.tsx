import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { io, type Socket } from 'socket.io-client'
import { useAuth } from '../../auth/context/AuthContext'
import { CHAT_SOCKET_PATH, SOCKET_SERVER_URL } from '../constants/socketServerUrl'
import { useSocketConnectionStatus } from '../hooks/useSocketConnectionStatus'
import { SocketContext } from './SocketContext'

type SocketProviderProps = {
  children: ReactNode
}

/**
 * Connects the chat Socket.IO client only while authenticated.
 * Cookies are sent with the handshake for JWT verification.
 */
export function SocketProvider({ children }: SocketProviderProps) {
  const { isAuthenticated, isLoading } = useAuth()
  const [socket, setSocket] = useState<Socket | null>(null)
  const { isConnected, isReconnecting } = useSocketConnectionStatus(socket)

  useEffect(() => {
    if (isLoading || !isAuthenticated) {
      setSocket((current) => {
        current?.disconnect()
        return null
      })
      return
    }

    const nextSocket = io(SOCKET_SERVER_URL, {
      path: CHAT_SOCKET_PATH,
      withCredentials: true,
    })

    setSocket(nextSocket)

    return () => {
      nextSocket.disconnect()
      setSocket(null)
    }
  }, [isAuthenticated, isLoading])

  const contextValue = useMemo(
    () => ({ socket, isConnected, isReconnecting }),
    [socket, isConnected, isReconnecting],
  )

  return <SocketContext.Provider value={contextValue}>{children}</SocketContext.Provider>
}
