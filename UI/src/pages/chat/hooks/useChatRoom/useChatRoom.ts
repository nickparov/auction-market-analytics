import { useCallback, useEffect, useState } from 'react'
import { useSocket } from '../../../../shared/socket/components/SocketContext'
import { toUIChatMessage } from '../../../../shared/socket/mappers/messageMappers'
import type { ChatRoomAckResponse } from '../../../../domain/chat/chatRoomAck'
import type { UIChatMessage } from '../../../../domain/chat/UIChatMessage'
import { useChatSocketListeners } from './hooks/useChatSocketListeners'
import { useTypingExpiry } from './hooks/useTypingExpiry'
import { useThrottled } from './hooks/useThrottled'
import { createOutgoingChatMessagePayload } from './utils/createOutgoingChatMessagePayload'

export function useChatRoom(chatRoomId: string) {
  const { socket } = useSocket()
  const [messages, setMessages] = useState<UIChatMessage[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [isTyping, setIsTyping] = useState(false)

  const currentUserId = socket?.id?.slice(0, 3) ?? ''

  const appendMessage = useCallback((message: UIChatMessage) => {
    setMessages((previousMessages) => {
      if (previousMessages.some((existing) => existing.id === message.id)) {
        return previousMessages
      }

      return [...previousMessages, message]
    })
  }, [])

  const replaceMessages = useCallback((nextMessages: UIChatMessage[]) => {
    setMessages(nextMessages)
  }, [])

  useChatSocketListeners({
    chatRoomId,
    onIncomingMessage: appendMessage,
    onRemoteTyping: () => setIsTyping(true),
  })

  useTypingExpiry(messages.length, isTyping, setIsTyping)

  useEffect(() => {
    if (!socket) {
      setIsConnected(false)
      return
    }

    function handleTransportDisconnect() {
      setIsConnected(false)
    }

    socket.on('disconnect', handleTransportDisconnect)

    return () => {
      socket.off('disconnect', handleTransportDisconnect)
    }
  }, [socket])

  function connectChat() {
    if (!socket?.connected) {
      return
    }

    console.log('[chat] emit connect-chat-request', chatRoomId)
    socket.emit(
      'connect-chat-request',
      { chatRoomId },
      (response: ChatRoomAckResponse) => {
        console.log('[chat] ack connect-chat-request', response)

        if (response.ok) {
          setIsConnected(true)

          const historyParsed = response.history?.map(toUIChatMessage)
          replaceMessages(historyParsed ?? [])
          return
        }

        console.error('connect-chat-request rejected:', response.error)
      },
    )
  }

  function disconnectChat() {
    if (!socket?.connected) {
      return
    }

    console.log('[chat] emit disconnect-chat', chatRoomId)
    socket.emit(
      'disconnect-chat',
      { chatRoomId },
      (response: ChatRoomAckResponse) => {
        console.log('[chat] ack disconnect-chat', response)

        if (response.ok) {
          setIsConnected(false)
          return
        }

        console.error('disconnect-chat rejected:', response.error)
      },
    )
  }

  function sendMessage(body: string) {
    if (!socket?.connected) {
      return
    }

    const payload = createOutgoingChatMessagePayload(body, socket.id ?? '', chatRoomId)
    if (payload === null) {
      return
    }

    console.log('[chat] emit message', payload)
    socket.emit('message', payload)
  }

  const notifyTyping = useThrottled(() => {
    if (!socket?.connected) {
      return
    }

    socket.emit('typing', { userId: socket.id, chatRoomId })
  }, 300)

  return {
    messages,
    isConnected,
    isTyping,
    currentUserId,
    connectChat,
    disconnectChat,
    sendMessage,
    notifyTyping,
  }
}
