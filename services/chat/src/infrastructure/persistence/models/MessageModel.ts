import { Schema, model } from 'mongoose'
import type { ChatMessageKind } from '../../../domain/ChatMessage.js'

const MESSAGES_COLLECTION = 'messages'
const MESSAGE_KINDS: ChatMessageKind[] = ['text', 'system']

const messageSchema = new Schema(
  {
    kind: { type: String, enum: MESSAGE_KINDS, required: true },
    senderId: { type: String, required: true },
    authorName: { type: String, required: true },
    body: { type: String, required: true },
    sentAt: { type: Date, required: true, default: Date.now },
  },
  { collection: MESSAGES_COLLECTION, versionKey: false },
)

messageSchema.index({ sentAt: -1 })

export const MessageModel = model('Message', messageSchema)
