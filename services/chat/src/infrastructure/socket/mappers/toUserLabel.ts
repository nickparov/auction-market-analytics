import type { Socket } from 'socket.io'

const USER_LABEL_LENGTH = 3

export function toUserLabel(socket: Socket): string {
  return socket.id.slice(0, USER_LABEL_LENGTH)
}
