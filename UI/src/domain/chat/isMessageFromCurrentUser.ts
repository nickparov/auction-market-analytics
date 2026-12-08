export function isMessageFromCurrentUser(
  senderId: string,
  currentUserId: string,
): boolean {
  return senderId === currentUserId
}
