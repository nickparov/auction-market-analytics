import type { Socket } from 'socket.io'

export function handleDisconnect(socket: Socket, reason: string): void {
  console.log(`connection closed — socketId=${socket.id}, reason=${reason}`)
}
