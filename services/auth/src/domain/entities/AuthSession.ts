export class AuthSession {
  constructor(
    readonly id: string,
    readonly userId: string,
    readonly refreshTokenHash: string,
    readonly expiresAt: Date,
    readonly createdAt: Date,
    readonly revokedAt: Date | undefined = undefined,
  ) {}

  isActiveAt(moment: Date): boolean {
    return this.revokedAt === undefined && this.expiresAt.getTime() > moment.getTime()
  }

  rotated(refreshTokenHash: string, expiresAt: Date): AuthSession {
    return new AuthSession(this.id, this.userId, refreshTokenHash, expiresAt, this.createdAt, this.revokedAt)
  }

  revoked(moment: Date): AuthSession {
    return new AuthSession(this.id, this.userId, this.refreshTokenHash, this.expiresAt, this.createdAt, moment)
  }
}
