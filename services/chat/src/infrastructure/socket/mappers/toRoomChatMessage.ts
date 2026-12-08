import type { ChatMessage } from '../../../domain/ChatMessage.js'
import type { RoomChatMessage } from '../types/RoomChatMessage.js'

export function toRoomChatMessage(message: ChatMessage, chatRoomId: string): RoomChatMessage {
  return { ...message, chatRoomId }
}
