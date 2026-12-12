import {
  AccessTokenExpiredError,
  type AccessTokenClaims,
  type AccessTokenVerifier,
} from './AccessTokenVerifier.js'
import type { AuthCookieWriter, IssuedTokens } from './AuthCookieWriter.js'
import { AuthRefreshClient, AuthRefreshError } from './AuthRefreshClient.js'
import { UnauthorizedError } from './UnauthorizedError.js'

export type AuthenticateCredentialsInput = {
  accessToken: string | undefined
  refreshToken: string | undefined
  verifier: AccessTokenVerifier
  refreshClient: AuthRefreshClient
  onTokensRotated?: (tokens: IssuedTokens) => void
}

// Verify access JWT locally; only call auth refresh when access is missing/expired.
export async function authenticateCredentials(
  input: AuthenticateCredentialsInput,
): Promise<AccessTokenClaims> {
  if (input.accessToken) {
    try {
      return await input.verifier.verify(input.accessToken)
    } catch (error) {
      if (!(error instanceof AccessTokenExpiredError)) {
        throw new UnauthorizedError()
      }
    }
  }

  if (!input.refreshToken) {
    throw new UnauthorizedError()
  }

  let tokens: IssuedTokens
  try {
    tokens = await input.refreshClient.refresh(input.refreshToken)
  } catch (error) {
    if (error instanceof AuthRefreshError) {
      throw new UnauthorizedError()
    }
    throw error
  }

  input.onTokensRotated?.(tokens)

  try {
    return await input.verifier.verify(tokens.accessToken)
  } catch {
    throw new UnauthorizedError()
  }
}

export type AuthenticateWithCookieWriterInput = Omit<AuthenticateCredentialsInput, 'onTokensRotated'> & {
  cookieWriter: AuthCookieWriter
  setCookieHeaders: (headers: string[]) => void
}

export async function authenticateCredentialsAndSetCookies(
  input: AuthenticateWithCookieWriterInput,
): Promise<AccessTokenClaims> {
  return authenticateCredentials({
    ...input,
    onTokensRotated: (tokens) => {
      input.setCookieHeaders(input.cookieWriter.toSetCookieHeaders(tokens))
    },
  })
}
