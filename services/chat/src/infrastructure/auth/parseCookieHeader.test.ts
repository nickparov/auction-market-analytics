import { describe, expect, it } from 'vitest'
import { parseCookieHeader, readAccessTokenFromHandshake } from './parseCookieHeader.js'

describe('parseCookieHeader', () => {
  it('parses access_token from cookie header', () => {
    const cookies = parseCookieHeader('foo=bar; access_token=abc.def.ghi; other=1')
    expect(cookies.access_token).toBe('abc.def.ghi')
  })

  it('returns undefined when access_token is missing', () => {
    expect(readAccessTokenFromHandshake('foo=bar')).toBeUndefined()
  })
})
