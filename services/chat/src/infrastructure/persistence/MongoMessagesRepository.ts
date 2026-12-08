import type { Types } from 'mongoose'
import type { MessagesRepository } from '../../application/ports/MessagesRepository.js'
import { MessageModel } from './models/MessageModel.js'
import type { ChatMessage, ChatMessageKind, NewChatMessage } from '../../domain/ChatMessage.js'

type StoredMessage = {
  _id: Types.ObjectId
  kind: string
  senderId: string
  authorName: string
  body: string
  sentAt: Date
}

export class MongoMessagesRepository implements MessagesRepository {
  async create(newMessage: NewChatMessage): Promise<ChatMessage> {
    const document = await new MessageModel(newMessage).save()

    return this.#toChatMessage(document)
  }

  async readRecent(limit: number): Promise<ChatMessage[]> {
    const newestFirst = await MessageModel.find().sort({ sentAt: -1 }).limit(limit).lean()

    return newestFirst.reverse().map((document) => this.#toChatMessage(document))
  }

  #toChatMessage(document: StoredMessage): ChatMessage {
    return {
      id: document._id.toString(),
      // The schema's enum restricts stored values to ChatMessageKind.
      kind: document.kind as ChatMessageKind,
      senderId: document.senderId,
      authorName: document.authorName,
      body: document.body,
      sentAt: document.sentAt.toISOString(),
    }
  }
}
