import type { IAuthSessionRepository } from '../../ports/IAuthSessionRepository.js'
import type { ITokenService } from '../../ports/ITokenService.js'

export class LogoutUser {
  constructor(
    private readonly authSessionRepository: IAuthSessionRepository,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(refreshToken: string): Promise<void> {
    const session = await this.authSessionRepository.findByRefreshTokenHash(
      this.tokenService.hashRefreshToken(refreshToken),
    )

    if (!session) {
      return
    }

    await this.authSessionRepository.save(session.revoked(new Date()))
  }
}
