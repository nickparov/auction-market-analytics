export type ChatMessageKind = 'text' | 'system'

export type NewChatMessage = {
  kind: ChatMessageKind
  senderId: string
  authorName: string
  body: string
}

export type ChatMessage = NewChatMessage & {
  id: string
  sentAt: string
}
