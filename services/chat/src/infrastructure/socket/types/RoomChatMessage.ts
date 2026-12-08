import type { ChatMessage } from '../../../domain/ChatMessage.js'

/** A chat message as sent to clients: tagged with the room it belongs to. */
export type RoomChatMessage = ChatMessage & {
  chatRoomId: string
}
