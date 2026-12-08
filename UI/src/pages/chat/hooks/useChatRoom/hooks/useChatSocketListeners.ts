import { useEffect, useRef } from 'react'
import { useSocket } from '../../../../../shared/socket/components/SocketContext'
import { toUIChatMessage } from '../../../../../shared/socket/mappers/messageMappers'
import type { ChatMessage } from '../../../../../domain/chat/ChatMessage'
import type { ChatTypingPayload } from '../../../../../domain/chat/ChatTypingPayload'
import type { UIChatMessage } from '../../../../../domain/chat/UIChatMessage'

type UseChatSocketListenersParams = {
  chatRoomId: string
  onIncomingMessage: (message: UIChatMessage) => void
  onRemoteTyping: () => void
}

export function useChatSocketListeners({
  chatRoomId,
  onIncomingMessage,
  onRemoteTyping,
}: UseChatSocketListenersParams) {
  const { socket } = useSocket()
  const onIncomingMessageRef = useRef(onIncomingMessage)
  const onRemoteTypingRef = useRef(onRemoteTyping)

  useEffect(() => {
    onIncomingMessageRef.current = onIncomingMessage
    onRemoteTypingRef.current = onRemoteTyping
  }, [onIncomingMessage, onRemoteTyping])

  useEffect(() => {
    if (!socket) {
      return
    }

    const currentSocket = socket

    function handleIncomingMessage(payload: ChatMessage) {
      if (payload.chatRoomId !== chatRoomId) {
        return
      }

      console.log('[chat] receive message', payload)
      onIncomingMessageRef.current(toUIChatMessage(payload))
    }

    function handleTyping(payload: ChatTypingPayload) {
      if (payload.chatRoomId !== chatRoomId) {
        return
      }

      console.log('[chat] receive typing', payload)
      if (payload.userId === currentSocket.id) {
        return
      }
      onRemoteTypingRef.current()
    }

    currentSocket.on('message', handleIncomingMessage)
    currentSocket.on('typing', handleTyping)

    return () => {
      currentSocket.off('message', handleIncomingMessage)
      currentSocket.off('typing', handleTyping)
    }
  }, [socket, chatRoomId])
}
