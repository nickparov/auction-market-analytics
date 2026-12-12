import { describe, expect, it } from 'vitest'
import {
  parseCookieHeader,
  readAccessTokenFromHandshake,
  readRefreshTokenFromHandshake,
} from './parseCookieHeader.js'

describe('cookie header helpers', () => {
  it('extracts access and refresh tokens for handshake auth', () => {
    const header = 'access_token=abc; refresh_token=xyz; other=1'
    expect(readAccessTokenFromHandshake(header)).toBe('abc')
    expect(readRefreshTokenFromHandshake(header)).toBe('xyz')
  })

  it('parses forged userId cookies without treating them as auth', () => {
    const cookies = parseCookieHeader('userId=forged; access_token=real')
    expect(cookies.userId).toBe('forged')
    expect(cookies.access_token).toBe('real')
  })
})
