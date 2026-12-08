import { describe, expect, it, vi, beforeEach } from 'vitest'
import { AuthApiClient } from './AuthApiClient'

describe('AuthApiClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns null on 401 for getMe', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 401,
        ok: false,
      }),
    )

    const client = new AuthApiClient()
    await expect(client.getMe()).resolves.toBeNull()
  })

  it('posts google id token on login', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        user: { id: '1', email: 'a@b.c', displayName: 'A', pictureUrl: '' },
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new AuthApiClient()
    const user = await client.loginWithGoogle('token')
    expect(user.id).toBe('1')
    expect(fetchMock).toHaveBeenCalledWith(
      '/v1/auth/google',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })
})
