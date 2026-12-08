import type { Server, Socket } from 'socket.io'
import type { LeaveChat } from '../../LeaveChat.js'
import { isChatRoomAck } from '../../../../../infrastructure/socket/guards/isChatRoomAck.js'
import { toUserLabel } from '../../../../../infrastructure/socket/mappers/toUserLabel.js'
import { parseChatRoomRequest } from '../../../../../infrastructure/socket/utils/parseChatRoomRequest.js'
import { LeaveChatPresenter } from '../presenters/LeaveChatPresenter.js'

const presenter = new LeaveChatPresenter()

export async function handleDisconnectChat(
  io: Server,
  socket: Socket,
  payload: unknown,
  ack: unknown,
  leaveChat: LeaveChat,
): Promise<void> {
  try {
    const { chatRoomId } = parseChatRoomRequest(payload)

    await socket.leave(chatRoomId)

    console.log(`left chat room — socketId=${socket.id}, room=${chatRoomId}`)

    const goodbyeMessage = await leaveChat.execute({ userLabel: toUserLabel(socket) })

    io.to(chatRoomId).emit(
      'message',
      presenter.presentGoodbye(goodbyeMessage, chatRoomId),
    )

    if (isChatRoomAck(ack)) {
      ack({ ok: true, room: chatRoomId })
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to leave chat room'

    console.error(`failed to leave chat room — socketId=${socket.id}, error=${message}`)

    if (isChatRoomAck(ack)) {
      ack({ ok: false, error: message })
    }
  }
}
