export type ChatMessageKind = 'text' | 'system'

export type ChatMessage = {
  id: string
  kind: ChatMessageKind
  senderId: string
  authorName: string
  body: string
  sentAt: string
  chatRoomId?: string
}
