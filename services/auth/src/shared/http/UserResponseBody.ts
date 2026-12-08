import type { User } from '../../domain/entities/User.js'

export type UserResponseBody = {
  readonly user: {
    readonly id: string
    readonly email: string
    readonly displayName: string
    readonly pictureUrl: string
  }
}

export function toUserResponseBody(user: User): UserResponseBody {
  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      pictureUrl: user.pictureUrl,
    },
  }
}
