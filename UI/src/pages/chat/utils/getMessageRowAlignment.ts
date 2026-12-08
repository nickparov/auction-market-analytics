import { isMessageFromCurrentUser } from '../../../domain/chat/isMessageFromCurrentUser'
import type { UIChatMessage } from '../../../domain/chat/UIChatMessage'

export function getMessageRowAlignment(
  message: UIChatMessage,
  currentUserId: string,
): 'flex-start' | 'flex-end' | 'center' {
  if (message.kind === 'system') {
    return 'center'
  }

  if (isMessageFromCurrentUser(message.senderId, currentUserId)) {
    return 'flex-end'
  }

  return 'flex-start'
}
