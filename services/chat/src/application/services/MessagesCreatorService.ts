import type { ChatMessage, NewChatMessage } from '../../domain/ChatMessage.js'
import type { MessagesRepository } from '../ports/MessagesRepository.js'

export type NewTextMessage = Omit<NewChatMessage, 'kind'>

export class MessagesCreatorService {
  private static readonly SYSTEM_SENDER_ID = 'system'
  private static readonly SYSTEM_AUTHOR_NAME = 'System'

  private readonly messagesRepository: MessagesRepository

  constructor(messagesRepository: MessagesRepository) {
    this.messagesRepository = messagesRepository
  }

  async createSystemMessage(body: string): Promise<ChatMessage> {
    return this.messagesRepository.create({
      kind: 'system',
      senderId: MessagesCreatorService.SYSTEM_SENDER_ID,
      authorName: MessagesCreatorService.SYSTEM_AUTHOR_NAME,
      body,
    })
  }

  async createTextMessage(newTextMessage: NewTextMessage): Promise<ChatMessage> {
    return this.messagesRepository.create({ ...newTextMessage, kind: 'text' })
  }
}
