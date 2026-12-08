import type { ChatMessage } from "./ChatMessage"

export type ChatRoomRequestPayload = {
  chatRoomId: string
}

export type ChatRoomAckResponse = {
  ok: boolean
  room?: string
  error?: string
  history?: ChatMessage[]
}
