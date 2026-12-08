import type { ChatMessage } from '../../../../../domain/ChatMessage.js'
import { toRoomChatMessage } from '../../../../../infrastructure/socket/mappers/toRoomChatMessage.js'
import type { RoomChatMessage } from '../../../../../infrastructure/socket/types/RoomChatMessage.js'

export class LeaveChatPresenter {
  presentGoodbye(message: ChatMessage, chatRoomId: string): RoomChatMessage {
    return toRoomChatMessage(message, chatRoomId)
  }
}
