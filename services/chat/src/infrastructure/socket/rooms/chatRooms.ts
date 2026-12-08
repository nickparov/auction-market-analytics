/** Rooms clients may join. Broadcasts target every socket in the room. */
const GLOBAL_CHAT_ROOM = 'global'
const KNOWN_CHAT_ROOMS: readonly string[] = [GLOBAL_CHAT_ROOM]

export function isKnownChatRoom(chatRoomId: string): boolean {
  return KNOWN_CHAT_ROOMS.includes(chatRoomId)
}
