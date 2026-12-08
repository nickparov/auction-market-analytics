import type { ChatMessageKind } from '../../../domain/chat/ChatMessage'
import type { MessageRenderer } from './types/MessageRenderer'
import { renderSystemMessage } from './SystemMessageRenderer'
import { renderTextMessage } from './TextMessageRenderer'

const messageRendererByKind: Record<ChatMessageKind, MessageRenderer> = {
  text: renderTextMessage,
  system: renderSystemMessage,
}

export function getMessageRenderer(kind: ChatMessageKind): MessageRenderer {
  return messageRendererByKind[kind]
}
