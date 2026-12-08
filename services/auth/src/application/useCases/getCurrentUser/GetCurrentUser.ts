import type { User } from '../../../domain/entities/User.js'
import { InvalidAccessTokenError } from '../../../domain/errors/AuthErrors.js'
import type { IAuthSessionRepository } from '../../ports/IAuthSessionRepository.js'
import type { IUserRepository } from '../../ports/IUserRepository.js'
import type { ITokenService } from '../../ports/ITokenService.js'

export class GetCurrentUser {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly authSessionRepository: IAuthSessionRepository,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(accessToken: string): Promise<User> {
    const claims = await this.tokenService.verifyAccessToken(accessToken)

    const session = await this.authSessionRepository.findById(claims.sessionId)
    if (!session || !session.isActiveAt(new Date())) {
      throw new InvalidAccessTokenError()
    }

    const user = await this.userRepository.findById(claims.userId)
    if (!user) {
      throw new InvalidAccessTokenError()
    }

    return user
  }
}
