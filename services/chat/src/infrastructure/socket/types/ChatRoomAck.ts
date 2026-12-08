import type { RoomChatMessage } from './RoomChatMessage.js'

export type ChatRoomAckResponse = {
  ok: boolean
  room?: string
  error?: string
  history?: RoomChatMessage[]
}

export type ChatRoomAck = (response: ChatRoomAckResponse) => void
