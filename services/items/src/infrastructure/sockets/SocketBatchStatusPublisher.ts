import type { Server } from 'socket.io'
import type {
  BatchStatusPublisherPort,
  BatchStatusUpdatePayload,
} from '../../application/ports/BatchStatusPublisherPort.js'

export class SocketBatchStatusPublisher implements BatchStatusPublisherPort {
  constructor(private readonly io: Server) {}

  publishToUser(userId: string, payload: BatchStatusUpdatePayload): void {
    this.io.to(`user:${userId}`).emit('batch-status-update', payload)
  }
}
