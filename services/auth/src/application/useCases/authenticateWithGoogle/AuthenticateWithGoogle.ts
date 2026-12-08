import { AuthSession } from '../../../domain/entities/AuthSession.js'
import { User } from '../../../domain/entities/User.js'
import type { IAuthSessionRepository } from '../../ports/IAuthSessionRepository.js'
import type { IUserRepository } from '../../ports/IUserRepository.js'
import type { GoogleProfile, IGoogleTokenVerifier } from '../../ports/IGoogleTokenVerifier.js'
import type { IIdGenerator } from '../../ports/IIdGenerator.js'
import type { ITokenService } from '../../ports/ITokenService.js'
import type { IssuedTokens } from '../../ports/IssuedTokens.js'
import type { SessionPolicy } from '../../ports/SessionPolicy.js'
import type { AuthenticatedSession } from '../../types/AuthenticatedSession.js'

export class AuthenticateWithGoogle {
  constructor(
    private readonly googleTokenVerifier: IGoogleTokenVerifier,
    private readonly userRepository: IUserRepository,
    private readonly authSessionRepository: IAuthSessionRepository,
    private readonly tokenService: ITokenService,
    private readonly idGenerator: IIdGenerator,
    private readonly sessionPolicy: SessionPolicy,
  ) {}

  async execute(idToken: string): Promise<AuthenticatedSession> {
    const googleProfile = await this.googleTokenVerifier.verify(idToken)
    const user = await this.upsertUser(googleProfile)
    const tokens = await this.startSession(user)

    return { user, tokens }
  }

  private async upsertUser(googleProfile: GoogleProfile): Promise<User> {
    const existingUser = await this.userRepository.findByGoogleSubjectId(googleProfile.subjectId)
    const user = existingUser
      ? existingUser.withProfile(googleProfile)
      : new User(
          this.idGenerator.generate(),
          googleProfile.subjectId,
          googleProfile.email,
          googleProfile.displayName,
          googleProfile.pictureUrl,
        )

    await this.userRepository.save(user)
    return user
  }

  private async startSession(user: User): Promise<IssuedTokens> {
    const now = new Date()
    const refreshToken = this.tokenService.generateRefreshToken()
    const session = new AuthSession(
      this.idGenerator.generate(),
      user.id,
      this.tokenService.hashRefreshToken(refreshToken),
      this.sessionPolicy.refreshTokenExpiryFrom(now),
      now,
    )

    await this.authSessionRepository.save(session)

    const accessToken = await this.tokenService.issueAccessToken({
      userId: user.id,
      sessionId: session.id,
    })

    return { accessToken, refreshToken }
  }
}
