import { InvalidRefreshTokenError } from '../../../domain/errors/AuthErrors.js'
import type { IAuthSessionRepository } from '../../ports/IAuthSessionRepository.js'
import type { IUserRepository } from '../../ports/IUserRepository.js'
import type { ITokenService } from '../../ports/ITokenService.js'
import type { SessionPolicy } from '../../ports/SessionPolicy.js'
import type { AuthenticatedSession } from '../../types/AuthenticatedSession.js'

export class RefreshSession {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly authSessionRepository: IAuthSessionRepository,
    private readonly tokenService: ITokenService,
    private readonly sessionPolicy: SessionPolicy,
  ) {}

  async execute(refreshToken: string): Promise<AuthenticatedSession> {
    const now = new Date()
    const session = await this.authSessionRepository.findByRefreshTokenHash(
      this.tokenService.hashRefreshToken(refreshToken),
    )

    if (!session || !session.isActiveAt(now)) {
      throw new InvalidRefreshTokenError()
    }

    const user = await this.userRepository.findById(session.userId)
    if (!user) {
      throw new InvalidRefreshTokenError()
    }

    const rotatedRefreshToken = this.tokenService.generateRefreshToken()
    const rotatedSession = session.rotated(
      this.tokenService.hashRefreshToken(rotatedRefreshToken),
      this.sessionPolicy.refreshTokenExpiryFrom(now),
    )
    await this.authSessionRepository.save(rotatedSession)

    const accessToken = await this.tokenService.issueAccessToken({
      userId: user.id,
      sessionId: rotatedSession.id,
    })

    return { user, tokens: { accessToken, refreshToken: rotatedRefreshToken } }
  }
}
