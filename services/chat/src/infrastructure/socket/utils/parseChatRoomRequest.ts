import { isKnownChatRoom } from '../rooms/chatRooms.js'
import type { ChatRoomRequest } from '../types/ChatRoomRequest.js'

const INVALID_CHAT_ROOM_ERROR = 'Missing or unknown chatRoomId'

export function parseChatRoomRequest(payload: unknown): ChatRoomRequest {
  if (!isChatRoomRequest(payload)) {
    throw new Error(INVALID_CHAT_ROOM_ERROR)
  }

  return payload
}

function isChatRoomRequest(value: unknown): value is ChatRoomRequest {
  if (value === null || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<ChatRoomRequest>

  return typeof candidate.chatRoomId === 'string' && isKnownChatRoom(candidate.chatRoomId)
}
