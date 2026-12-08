import { AuthSession } from '../../domain/entities/AuthSession.js'
import type { IAuthSessionRepository } from '../../application/ports/IAuthSessionRepository.js'
import { AuthSessionModel, type AuthSessionDocument } from './models/AuthSessionModel.js'

export class MongoAuthSessionRepository implements IAuthSessionRepository {
  async findById(id: string): Promise<AuthSession | undefined> {
    const document = await AuthSessionModel.findById(id).lean<AuthSessionDocument>()
    return document ? this.toEntity(document) : undefined
  }

  async findByRefreshTokenHash(refreshTokenHash: string): Promise<AuthSession | undefined> {
    const document = await AuthSessionModel.findOne({ refreshTokenHash }).lean<AuthSessionDocument>()
    return document ? this.toEntity(document) : undefined
  }

  async save(session: AuthSession): Promise<void> {
    await AuthSessionModel.updateOne(
      { _id: session.id },
      {
        $set: {
          userId: session.userId,
          refreshTokenHash: session.refreshTokenHash,
          expiresAt: session.expiresAt,
          createdAt: session.createdAt,
          ...(session.revokedAt ? { revokedAt: session.revokedAt } : {}),
        },
      },
      { upsert: true },
    )
  }

  private toEntity(document: AuthSessionDocument): AuthSession {
    return new AuthSession(
      document._id,
      document.userId,
      document.refreshTokenHash,
      document.expiresAt,
      document.createdAt,
      document.revokedAt ?? undefined,
    )
  }
}
