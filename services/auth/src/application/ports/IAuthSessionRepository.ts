import type { AuthSession } from '../../domain/entities/AuthSession.js'

export interface IAuthSessionRepository {
  findById(id: string): Promise<AuthSession | undefined>
  findByRefreshTokenHash(refreshTokenHash: string): Promise<AuthSession | undefined>
  save(session: AuthSession): Promise<void>
}
