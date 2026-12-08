export const GLOBAL_CHAT_ROOM_ID = 'global'

export function aiHelperChatRoomId(userId: string): string {
  return `ai-helper-${userId}`
}
