import type { ChatMessageKind } from './ChatMessage'

type ChatMessagePayloadInput = {
  kind?: ChatMessageKind
  senderId: string
  authorName: string
  body: string
  chatRoomId: string
}

export class ChatMessagePayload {
  readonly kind: ChatMessageKind
  readonly senderId: string
  readonly authorName: string
  readonly body: string
  readonly chatRoomId: string

  constructor(input: ChatMessagePayloadInput) {
    this.kind = input.kind ?? 'text'
    this.senderId = input.senderId
    this.authorName = input.authorName
    this.body = input.body.trim()
    this.chatRoomId = input.chatRoomId
  }
}
