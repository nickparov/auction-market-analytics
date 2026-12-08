import type { ChatMessage } from '../../../domain/ChatMessage.js'
import type { MessagesCreatorService, NewTextMessage } from '../../services/MessagesCreatorService.js'

export type PostMessageInput = NewTextMessage

export class PostMessage {
  readonly #messageCreator: MessagesCreatorService

  constructor(messageCreator: MessagesCreatorService) {
    this.#messageCreator = messageCreator
  }

  async execute(input: PostMessageInput): Promise<ChatMessage> {
    return this.#messageCreator.createTextMessage(input)
  }
}
