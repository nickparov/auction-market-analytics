import { describe, expect, it } from 'vitest'
import { AuthSession } from '../../../domain/entities/AuthSession.js'
import { User } from '../../../domain/entities/User.js'
import { InvalidGoogleTokenError } from '../../../domain/errors/AuthErrors.js'
import type { IAuthSessionRepository } from '../../ports/IAuthSessionRepository.js'
import type { IUserRepository } from '../../ports/IUserRepository.js'
import type { GoogleProfile, IGoogleTokenVerifier } from '../../ports/IGoogleTokenVerifier.js'
import type { IIdGenerator } from '../../ports/IIdGenerator.js'
import type { AccessTokenClaims, ITokenService } from '../../ports/ITokenService.js'
import { SessionPolicy } from '../../ports/SessionPolicy.js'
import { AuthenticateWithGoogle } from './AuthenticateWithGoogle.js'

const REFRESH_TOKEN_TTL_SECONDS = 3600
const GOOGLE_PROFILE: GoogleProfile = {
  subjectId: 'google-subject-1',
  email: 'ada@example.com',
  displayName: 'Ada Lovelace',
  pictureUrl: 'https://example.com/ada.png',
}

class FakeGoogleTokenVerifier implements IGoogleTokenVerifier {
  constructor(private readonly profile: GoogleProfile | undefined) {}

  async verify(): Promise<GoogleProfile> {
    if (!this.profile) {
      throw new InvalidGoogleTokenError()
    }
    return this.profile
  }
}

class InMemoryUserRepository implements IUserRepository {
  readonly users = new Map<string, User>()

  async findById(id: string) {
    return this.users.get(id)
  }

  async findByGoogleSubjectId(googleSubjectId: string) {
    return [...this.users.values()].find((user) => user.googleSubjectId === googleSubjectId)
  }

  async save(user: User) {
    this.users.set(user.id, user)
  }
}

class InMemoryAuthSessionRepository implements IAuthSessionRepository {
  readonly sessions = new Map<string, AuthSession>()

  async findById(id: string) {
    return this.sessions.get(id)
  }

  async findByRefreshTokenHash(refreshTokenHash: string) {
    return [...this.sessions.values()].find((session) => session.refreshTokenHash === refreshTokenHash)
  }

  async save(session: AuthSession) {
    this.sessions.set(session.id, session)
  }
}

class FakeTokenService implements ITokenService {
  async issueAccessToken(claims: AccessTokenClaims) {
    return `access:${claims.userId}:${claims.sessionId}`
  }

  async verifyAccessToken(): Promise<AccessTokenClaims> {
    throw new Error('not used')
  }

  generateRefreshToken() {
    return 'raw-refresh-token'
  }

  hashRefreshToken(refreshToken: string) {
    return `hash(${refreshToken})`
  }
}

class SequentialIdGenerator implements IIdGenerator {
  private nextId = 1

  generate() {
    return `id-${this.nextId++}`
  }
}

function createUseCase(googleProfile: GoogleProfile | undefined) {
  const userRepository = new InMemoryUserRepository()
  const authSessionRepository = new InMemoryAuthSessionRepository()
  const useCase = new AuthenticateWithGoogle(
    new FakeGoogleTokenVerifier(googleProfile),
    userRepository,
    authSessionRepository,
    new FakeTokenService(),
    new SequentialIdGenerator(),
    new SessionPolicy(REFRESH_TOKEN_TTL_SECONDS),
  )

  return { useCase, userRepository, authSessionRepository }
}

describe('AuthenticateWithGoogle', () => {
  it('creates a new user and a session with a hashed refresh token', async () => {
    const { useCase, userRepository, authSessionRepository } = createUseCase(GOOGLE_PROFILE)

    const result = await useCase.execute('google-id-token')

    expect(result.user.googleSubjectId).toBe(GOOGLE_PROFILE.subjectId)
    expect(result.user.email).toBe(GOOGLE_PROFILE.email)
    expect(userRepository.users.size).toBe(1)

    const [session] = [...authSessionRepository.sessions.values()]
    expect(session.userId).toBe(result.user.id)
    expect(session.refreshTokenHash).toBe('hash(raw-refresh-token)')
    expect(session.refreshTokenHash).not.toBe(result.tokens.refreshToken)
    expect(result.tokens.refreshToken).toBe('raw-refresh-token')
    expect(result.tokens.accessToken).toBe(`access:${result.user.id}:${session.id}`)
  })

  it('reuses the existing user and refreshes the profile on repeat sign-in', async () => {
    const { useCase, userRepository } = createUseCase(GOOGLE_PROFILE)
    const first = await useCase.execute('google-id-token')

    const second = await useCase.execute('google-id-token')

    expect(second.user.id).toBe(first.user.id)
    expect(userRepository.users.size).toBe(1)
  })

  it('rejects an invalid Google token without creating anything', async () => {
    const { useCase, userRepository, authSessionRepository } = createUseCase(undefined)

    await expect(useCase.execute('bad-token')).rejects.toBeInstanceOf(InvalidGoogleTokenError)

    expect(userRepository.users.size).toBe(0)
    expect(authSessionRepository.sessions.size).toBe(0)
  })
})
