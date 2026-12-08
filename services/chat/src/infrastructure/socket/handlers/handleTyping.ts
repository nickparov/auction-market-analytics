import type { Server, Socket } from 'socket.io'
import { isChatTypingPayload } from '../guards/isChatTypingPayload.js'

export function handleTyping(io: Server, socket: Socket, payload: unknown): void {
  if (!isChatTypingPayload(payload) || !socket.rooms.has(payload.chatRoomId)) {
    return
  }

  io.to(payload.chatRoomId).emit('typing', payload)
}
