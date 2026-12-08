import type { ChatMessage, NewChatMessage } from '../../domain/ChatMessage.js'

export interface MessagesRepository {
  create(newMessage: NewChatMessage): Promise<ChatMessage>
  readRecent(limit: number): Promise<ChatMessage[]>
}
