import { describe, expect, it } from 'vitest'
import { parseCookieHeader, readAccessTokenFromHandshake } from './parseCookieHeader.js'

describe('socket cookie auth helpers', () => {
  it('extracts access_token for handshake auth', () => {
    expect(readAccessTokenFromHandshake('access_token=abc; other=1')).toBe('abc')
  })

  it('does not invent a user id from cookies', () => {
    const cookies = parseCookieHeader('userId=forged; access_token=real')
    expect(cookies.userId).toBe('forged')
    expect(cookies.access_token).toBe('real')
  })
})
