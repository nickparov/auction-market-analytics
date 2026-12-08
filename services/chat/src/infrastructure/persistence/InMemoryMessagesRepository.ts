import crypto from 'node:crypto'
import type { MessagesRepository } from '../../application/ports/MessagesRepository.js'
import type { ChatMessage, NewChatMessage } from '../../domain/ChatMessage.js'

/**
 * Keeps history in process memory. Lost on server restart.
 */
export class InMemoryMessagesRepository implements MessagesRepository {
  readonly #messages: ChatMessage[] = []

  async create(newMessage: NewChatMessage): Promise<ChatMessage> {
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      kind: newMessage.kind,
      senderId: newMessage.senderId,
      authorName: newMessage.authorName,
      body: newMessage.body,
      sentAt: new Date().toISOString(),
    }

    this.#messages.push(message)

    return message
  }

  async readRecent(limit: number): Promise<ChatMessage[]> {
    return this.#messages.slice(-limit)
  }
}
