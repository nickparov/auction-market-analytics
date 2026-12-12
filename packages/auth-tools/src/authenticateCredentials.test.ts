import { describe, expect, it, vi } from 'vitest'
import { AccessTokenExpiredError, type AccessTokenVerifier } from './AccessTokenVerifier.js'
import type { AuthRefreshClient } from './AuthRefreshClient.js'
import { AuthRefreshError } from './AuthRefreshClient.js'
import { authenticateCredentials } from './authenticateCredentials.js'
import { UnauthorizedError } from './UnauthorizedError.js'

function createVerifier(impl: AccessTokenVerifier['verify']): AccessTokenVerifier {
  return { verify: impl } as AccessTokenVerifier
}

function createRefreshClient(impl: AuthRefreshClient['refresh']): AuthRefreshClient {
  return { refresh: impl } as AuthRefreshClient
}

describe('authenticateCredentials', () => {
  it('returns claims when access token is valid', async () => {
    const claims = await authenticateCredentials({
      accessToken: 'valid',
      refreshToken: 'refresh',
      verifier: createVerifier(async () => ({ userId: 'u1', sessionId: 's1' })),
      refreshClient: createRefreshClient(async () => {
        throw new Error('should not refresh')
      }),
    })

    expect(claims).toEqual({ userId: 'u1', sessionId: 's1' })
  })

  it('refreshes when access token is expired and refresh succeeds', async () => {
    const onTokensRotated = vi.fn()
    const verifier = createVerifier(
      vi
        .fn()
        .mockRejectedValueOnce(new AccessTokenExpiredError())
        .mockResolvedValueOnce({ userId: 'u1', sessionId: 's1' }),
    )

    const claims = await authenticateCredentials({
      accessToken: 'expired',
      refreshToken: 'refresh',
      verifier,
      refreshClient: createRefreshClient(async () => ({
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
      })),
      onTokensRotated,
    })

    expect(claims).toEqual({ userId: 'u1', sessionId: 's1' })
    expect(onTokensRotated).toHaveBeenCalledWith({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    })
  })

  it('refreshes when access token is missing and refresh succeeds', async () => {
    const claims = await authenticateCredentials({
      accessToken: undefined,
      refreshToken: 'refresh',
      verifier: createVerifier(async () => ({ userId: 'u2', sessionId: 's2' })),
      refreshClient: createRefreshClient(async () => ({
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
      })),
    })

    expect(claims).toEqual({ userId: 'u2', sessionId: 's2' })
  })

  it('rejects when refresh fails after expired access', async () => {
    await expect(
      authenticateCredentials({
        accessToken: 'expired',
        refreshToken: 'refresh',
        verifier: createVerifier(async () => {
          throw new AccessTokenExpiredError()
        }),
        refreshClient: createRefreshClient(async () => {
          throw new AuthRefreshError()
        }),
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('rejects invalid access signatures without attempting refresh', async () => {
    const refresh = vi.fn()
    await expect(
      authenticateCredentials({
        accessToken: 'forged',
        refreshToken: 'refresh',
        verifier: createVerifier(async () => {
          throw new Error('bad signature')
        }),
        refreshClient: createRefreshClient(refresh),
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError)
    expect(refresh).not.toHaveBeenCalled()
  })

  it('rejects when both cookies are missing', async () => {
    await expect(
      authenticateCredentials({
        accessToken: undefined,
        refreshToken: undefined,
        verifier: createVerifier(async () => ({ userId: 'u', sessionId: 's' })),
        refreshClient: createRefreshClient(async () => {
          throw new Error('should not refresh')
        }),
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError)
  })
})
