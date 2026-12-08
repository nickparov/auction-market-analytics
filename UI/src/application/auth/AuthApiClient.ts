import type { AuthUser } from '../../domain/auth/AuthUser'

type UserResponse = {
  user: AuthUser
}

async function parseJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T
}

export class AuthApiClient {
  async getMe(): Promise<AuthUser | null> {
    const response = await fetch('/v1/auth/me', {
      method: 'GET',
      credentials: 'include',
    })

    if (response.status === 401) {
      return null
    }

    if (!response.ok) {
      throw new Error(`Failed to load current user (${response.status})`)
    }

    const body = await parseJson<UserResponse>(response)
    return body.user
  }

  async loginWithGoogle(idToken: string): Promise<AuthUser> {
    const response = await fetch('/v1/auth/google', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null)
      const message =
        errorBody && typeof errorBody === 'object' && 'error' in errorBody
          ? String((errorBody as { error: unknown }).error)
          : `Google login failed (${response.status})`
      throw new Error(message)
    }

    const body = await parseJson<UserResponse>(response)
    return body.user
  }

  async refreshSession(): Promise<AuthUser> {
    const response = await fetch('/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(`Session refresh failed (${response.status})`)
    }

    const body = await parseJson<UserResponse>(response)
    return body.user
  }

  async logout(): Promise<void> {
    const response = await fetch('/v1/auth/logout', {
      method: 'POST',
      credentials: 'include',
    })

    if (!response.ok && response.status !== 204) {
      throw new Error(`Logout failed (${response.status})`)
    }
  }
}
