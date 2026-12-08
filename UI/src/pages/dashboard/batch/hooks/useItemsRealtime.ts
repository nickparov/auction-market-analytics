import { useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { useAuth } from '../../../../shared/auth/context/AuthContext'
import { ITEMS_SOCKET_PATH, SOCKET_SERVER_URL } from '../../../../shared/socket/constants/socketServerUrl'
import type { BatchRecord } from '../../../../domain/items/BatchRecord'

export type BatchStatusUpdate = {
  batchId: string
  status: BatchRecord['status'] | 'deleted'
  processedItems: number
  totalItems: number
  newItems: number
  updatedAt: string
}

export function useItemsRealtime(onBatchStatusUpdate: (update: BatchStatusUpdate) => void) {
  const { isAuthenticated, isLoading } = useAuth()
  const [socket, setSocket] = useState<Socket | null>(null)
  const handlerRef = useRef(onBatchStatusUpdate)
  handlerRef.current = onBatchStatusUpdate

  useEffect(() => {
    if (isLoading || !isAuthenticated) {
      setSocket((current) => {
        current?.disconnect()
        return null
      })
      return
    }

    const nextSocket = io(SOCKET_SERVER_URL, {
      path: ITEMS_SOCKET_PATH,
      withCredentials: true,
    })

    nextSocket.on('batch-status-update', (payload: BatchStatusUpdate) => {
      handlerRef.current(payload)
    })

    setSocket(nextSocket)

    return () => {
      nextSocket.disconnect()
      setSocket(null)
    }
  }, [isAuthenticated, isLoading])

  return socket
}
