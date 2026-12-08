import type { ChatMessageKind } from './ChatMessage'

export type UIChatMessage = {
  id: string
  kind: ChatMessageKind
  senderId: string
  authorName: string
  body: string
  sentAt: Date
}
