/** What a client may send on `message`. The server decides the message kind. */
export type IncomingMessagePayload = {
  senderId: string
  authorName: string
  body: string
  chatRoomId: string
}
