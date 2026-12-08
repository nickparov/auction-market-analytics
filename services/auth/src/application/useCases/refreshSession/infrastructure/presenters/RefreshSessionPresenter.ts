import type { AuthenticatedSession } from '../../../../types/AuthenticatedSession.js'
import {
  toUserResponseBody,
  type UserResponseBody,
} from '../../../../../shared/http/UserResponseBody.js'

export class RefreshSessionPresenter {
  present(session: AuthenticatedSession): UserResponseBody {
    return toUserResponseBody(session.user)
  }
}
