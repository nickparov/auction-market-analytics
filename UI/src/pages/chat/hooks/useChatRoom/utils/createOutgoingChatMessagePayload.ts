import { ChatMessagePayload } from '../../../../../domain/chat/ChatMessagePayload'

export function createOutgoingChatMessagePayload(
  body: string,
  socketId: string,
  chatRoomId: string,
): ChatMessagePayload | null {
  const trimmedBody = body.trim()
  if (trimmedBody.length === 0) {
    return null
  }

  const userId = socketId.slice(0, 3)

  return new ChatMessagePayload({
    kind: 'text',
    senderId: userId,
    authorName: `User ${userId}`,
    body: trimmedBody,
    chatRoomId,
  })
}
