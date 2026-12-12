import type { IssuedTokens } from './AuthCookieWriter.js'

export const INTERNAL_SERVICE_HEADER = 'x-internal-service'

export type AuthRefreshClientOptions = {
  authBaseUrl: string
  internalServiceSecret: string
  fetchImpl?: typeof fetch
}

export class AuthRefreshError extends Error {
  constructor(message = 'Session refresh failed') {
    super(message)
    this.name = 'AuthRefreshError'
  }
}

// Calls auth's Docker-network-only refresh endpoint with the caller's refresh cookie.
export class AuthRefreshClient {
  private readonly fetchImpl: typeof fetch

  constructor(private readonly options: AuthRefreshClientOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async refresh(refreshToken: string): Promise<IssuedTokens> {
    const baseUrl = this.options.authBaseUrl.replace(/\/$/, '')
    const response = await this.fetchImpl(`${baseUrl}/internal/v1/auth/refresh`, {
      method: 'POST',
      headers: {
        Cookie: `refresh_token=${encodeURIComponent(refreshToken)}`,
        [INTERNAL_SERVICE_HEADER]: this.options.internalServiceSecret,
      },
    })

    if (!response.ok) {
      throw new AuthRefreshError(`Session refresh failed (${response.status})`)
    }

    const body = (await response.json()) as Partial<IssuedTokens>
    if (
      typeof body.accessToken !== 'string' ||
      body.accessToken.length === 0 ||
      typeof body.refreshToken !== 'string' ||
      body.refreshToken.length === 0
    ) {
      throw new AuthRefreshError('Session refresh returned invalid tokens')
    }

    return {
      accessToken: body.accessToken,
      refreshToken: body.refreshToken,
    }
  }
}
