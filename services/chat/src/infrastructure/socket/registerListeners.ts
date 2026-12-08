import type { Server } from 'socket.io'
import type { ChatUseCases } from '../../application/useCases/ChatUseCases.js'
import { handleConnectChatRequest } from '../../application/useCases/joinChat/index.js'
import { handleDisconnectChat } from '../../application/useCases/leaveChat/index.js'
import { handleMessage } from '../../application/useCases/postMessage/index.js'
import { handleDisconnect } from './handlers/handleDisconnect.js'
import { handleTyping } from './handlers/handleTyping.js'

/**
 * Registers transport logging, chat room join / leave, message relay, and typing relay.
 * Every chat event carries a `chatRoomId`; unknown rooms are rejected.
 */
export function registerListeners(io: Server, chatUseCases: ChatUseCases): void {
  io.on('connection', (socket) => {
    console.log(
      `connection established — socketId=${socket.id}, transport=${socket.conn.transport.name}`,
    )

    socket.on('connect-chat-request', (payload: unknown, ack: unknown) => {
      void handleConnectChatRequest(io, socket, payload, ack, chatUseCases.joinChat)
    })

    socket.on('disconnect-chat', (payload: unknown, ack: unknown) => {
      void handleDisconnectChat(io, socket, payload, ack, chatUseCases.leaveChat)
    })

    socket.on('message', (payload: unknown) => {
      void handleMessage(io, socket, payload, chatUseCases.postMessage)
    })

    socket.on('typing', (payload: unknown) => {
      handleTyping(io, socket, payload)
    })

    socket.on('disconnect', (reason) => {
      handleDisconnect(socket, reason)
    })
  })
}
