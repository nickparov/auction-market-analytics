import type { User } from '../../../../../domain/entities/User.js'
import {
  toUserResponseBody,
  type UserResponseBody,
} from '../../../../../shared/http/UserResponseBody.js'

export class GetCurrentUserPresenter {
  present(user: User): UserResponseBody {
    return toUserResponseBody(user)
  }
}
