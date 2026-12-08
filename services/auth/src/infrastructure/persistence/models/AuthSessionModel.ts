import mongoose, { type InferSchemaType } from 'mongoose'

const authSessionSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    refreshTokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, required: true },
    revokedAt: { type: Date, required: false },
  },
  { collection: 'authSessions' },
)

authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export type AuthSessionDocument = InferSchemaType<typeof authSessionSchema> & { _id: string }

export const AuthSessionModel = mongoose.model('AuthSession', authSessionSchema)
