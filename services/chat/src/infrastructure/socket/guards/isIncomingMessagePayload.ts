import type { IncomingMessagePayload } from '../types/IncomingMessagePayload.js'
import { isKnownChatRoom } from '../rooms/chatRooms.js'

export function isIncomingMessagePayload(value: unknown): value is IncomingMessagePayload {
  if (value === null || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<IncomingMessagePayload>

  return (
    typeof candidate.senderId === 'string' &&
    typeof candidate.authorName === 'string' &&
    typeof candidate.body === 'string' &&
    typeof candidate.chatRoomId === 'string' &&
    isKnownChatRoom(candidate.chatRoomId)
  )
}
