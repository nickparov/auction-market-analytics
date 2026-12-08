import type { ChatMessage } from '../../../domain/ChatMessage.js'
import type { MessagesRepository } from '../../ports/MessagesRepository.js'
import type { MessagesCreatorService } from '../../services/MessagesCreatorService.js'

const CHAT_HISTORY_LIMIT = 50

export type JoinChatInput = {
  userLabel: string
}

export type JoinChatOutput = {
  welcomeMessage: ChatMessage
  history: ChatMessage[]
}

export class JoinChat {
  readonly #messageCreator: MessagesCreatorService
  readonly #messagesRepository: MessagesRepository

  constructor(messageCreator: MessagesCreatorService, messagesRepository: MessagesRepository) {
    this.#messageCreator = messageCreator
    this.#messagesRepository = messagesRepository
  }

  async execute(input: JoinChatInput): Promise<JoinChatOutput> {
    const previousMessages = await this.#messagesRepository.readRecent(CHAT_HISTORY_LIMIT)

    const welcomeMessage = await this.#messageCreator.createSystemMessage(
      `Welcome to the global chat room! User ${input.userLabel} has joined.`,
    )

    return {
      welcomeMessage,
      history: [...previousMessages, welcomeMessage],
    }
  }
}
