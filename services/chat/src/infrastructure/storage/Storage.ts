import type { MessagesRepository } from '../../application/ports/MessagesRepository.js'

export class Storage {
  readonly #messagesRepository: MessagesRepository
  readonly #close: () => Promise<void>

  constructor(
    messagesRepository: MessagesRepository,
    close: () => Promise<void>,
  ) {
    this.#messagesRepository = messagesRepository
    this.#close = close
  }

  get messagesRepository(): MessagesRepository {
    return this.#messagesRepository
  }

  async close(): Promise<void> {
    await this.#close()
  }
}
