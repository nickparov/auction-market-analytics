import type { ChatRoomAck } from '../types/ChatRoomAck.js'

export function isChatRoomAck(value: unknown): value is ChatRoomAck {
  return typeof value === 'function'
}
