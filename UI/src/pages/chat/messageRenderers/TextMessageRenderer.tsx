import { isMessageFromCurrentUser } from '../../../domain/chat/isMessageFromCurrentUser'
import type { UIChatMessage } from '../../../domain/chat/UIChatMessage'
import type { MessageRenderContext } from './types/MessageRenderContext'
import type { MessageRenderer } from './types/MessageRenderer'
import { renderIncomingTextMessage } from './IncomingTextMessageRenderer'
import { renderOutgoingTextMessage } from './OutgoingTextMessageRenderer'

export const renderTextMessage: MessageRenderer = (
  message: UIChatMessage,
  context: MessageRenderContext,
) => {
  if (isMessageFromCurrentUser(message.senderId, context.currentUserId)) {
    return renderOutgoingTextMessage(message, context)
  }

  return renderIncomingTextMessage(message, context)
}
