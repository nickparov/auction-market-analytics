import type { ChatMessage } from '../../../domain/chat/ChatMessage'
import type { UIChatMessage } from '../../../domain/chat/UIChatMessage'

export function toUIChatMessage(message: ChatMessage): UIChatMessage {
  return {
    id: message.id,
    kind: message.kind,
    senderId: message.senderId,
    authorName: message.authorName,
    body: message.body,
    sentAt: new Date(message.sentAt),
  }
}
