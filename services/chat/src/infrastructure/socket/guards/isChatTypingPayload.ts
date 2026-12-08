import type { ChatTypingPayload } from '../types/ChatTypingPayload.js'
import { isKnownChatRoom } from '../rooms/chatRooms.js'

export function isChatTypingPayload(value: unknown): value is ChatTypingPayload {
  if (value === null || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<ChatTypingPayload>

  return (
    typeof candidate.userId === 'string' &&
    typeof candidate.chatRoomId === 'string' &&
    isKnownChatRoom(candidate.chatRoomId)
  )
}
