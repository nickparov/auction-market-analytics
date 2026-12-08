import type { Server, Socket } from 'socket.io'
import type { JoinChat } from '../../JoinChat.js'
import { isChatRoomAck } from '../../../../../infrastructure/socket/guards/isChatRoomAck.js'
import { toUserLabel } from '../../../../../infrastructure/socket/mappers/toUserLabel.js'
import { parseChatRoomRequest } from '../../../../../infrastructure/socket/utils/parseChatRoomRequest.js'
import { JoinChatPresenter } from '../presenters/JoinChatPresenter.js'

const presenter = new JoinChatPresenter()

export async function handleConnectChatRequest(
  io: Server,
  socket: Socket,
  payload: unknown,
  ack: unknown,
  joinChat: JoinChat,
): Promise<void> {
  try {
    const { chatRoomId } = parseChatRoomRequest(payload)

    await socket.join(chatRoomId)

    console.log(`joined chat room — socketId=${socket.id}, room=${chatRoomId}`)

    const { welcomeMessage, history } = await joinChat.execute({
      userLabel: toUserLabel(socket),
    })

    io.to(chatRoomId).emit(
      'message',
      presenter.presentWelcome(welcomeMessage, chatRoomId),
    )

    if (isChatRoomAck(ack)) {
      ack({
        ok: true,
        room: chatRoomId,
        history: presenter.presentHistory(history, chatRoomId),
      })
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to join chat room'

    console.error(`failed to join chat room — socketId=${socket.id}, error=${message}`)

    if (isChatRoomAck(ack)) {
      ack({ ok: false, error: message })
    }
  }
}
