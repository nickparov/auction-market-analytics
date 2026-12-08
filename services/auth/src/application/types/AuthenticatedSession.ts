import type { User } from '../../domain/entities/User.js'
import type { IssuedTokens } from '../ports/IssuedTokens.js'

export interface AuthenticatedSession {
  readonly user: User
  readonly tokens: IssuedTokens
}
