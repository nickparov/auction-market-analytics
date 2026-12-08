import type { ChatMessage } from '../../../domain/ChatMessage.js'
import type { MessagesCreatorService } from '../../services/MessagesCreatorService.js'

export type LeaveChatInput = {
  userLabel: string
}

export class LeaveChat {
  readonly #messageCreator: MessagesCreatorService

  constructor(messageCreator: MessagesCreatorService) {
    this.#messageCreator = messageCreator
  }

  async execute(input: LeaveChatInput): Promise<ChatMessage> {
    return this.#messageCreator.createSystemMessage(
      `User ${input.userLabel} has left the global chat room.`,
    )
  }
}
