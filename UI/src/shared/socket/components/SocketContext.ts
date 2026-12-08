import { createContext, useContext } from 'react'
import type { Socket } from 'socket.io-client'

export type SocketContextValue = {
  socket: Socket | null
  isConnected: boolean
  isReconnecting: boolean
}

export const SocketContext = createContext<SocketContextValue>({
  socket: null,
  isConnected: false,
  isReconnecting: false,
})

export function useSocket(): SocketContextValue {
  return useContext(SocketContext)
}
