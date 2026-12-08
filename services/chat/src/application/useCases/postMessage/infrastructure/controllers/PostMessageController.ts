import type { Server, Socket } from 'socket.io'
import type { PostMessage } from '../../PostMessage.js'
import { isIncomingMessagePayload } from '../../../../../infrastructure/socket/guards/isIncomingMessagePayload.js'
import { PostMessagePresenter } from '../presenters/PostMessagePresenter.js'

const presenter = new PostMessagePresenter()

export async function handleMessage(
  io: Server,
  socket: Socket,
  payload: unknown,
  postMessage: PostMessage,
): Promise<void> {
  if (!isIncomingMessagePayload(payload)) {
    console.warn(`ignored invalid message payload — socketId=${socket.id}`, payload)
    return
  }

  const { chatRoomId } = payload

  if (!socket.rooms.has(chatRoomId)) {
    console.warn(
      `ignored message for a room the socket has not joined — socketId=${socket.id}, room=${chatRoomId}`,
    )
    return
  }

  try {
    const newMessage = await postMessage.execute({
      senderId: payload.senderId,
      authorName: payload.authorName,
      body: payload.body,
    })

    console.log(
      `message stored+relay — socketId=${socket.id}, room=${chatRoomId}, messageId=${newMessage.id}`,
    )

    io.to(chatRoomId).emit('message', presenter.present(newMessage, chatRoomId))
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to post message'

    console.error(`failed to post message — socketId=${socket.id}, error=${message}`)
  }
}
