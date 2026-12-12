const ACCESS_TOKEN_COOKIE = 'access_token'
const REFRESH_TOKEN_COOKIE = 'refresh_token'

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) {
    return {}
  }

  const cookies: Record<string, string> = {}
  for (const part of cookieHeader.split(';')) {
    const separatorIndex = part.indexOf('=')
    if (separatorIndex === -1) {
      continue
    }
    const name = part.slice(0, separatorIndex).trim()
    const value = part.slice(separatorIndex + 1).trim()
    if (name) {
      cookies[name] = decodeURIComponent(value)
    }
  }
  return cookies
}

export function readAccessTokenFromCookies(
  cookies: Record<string, string> | undefined,
): string | undefined {
  const value = cookies?.[ACCESS_TOKEN_COOKIE]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

export function readRefreshTokenFromCookies(
  cookies: Record<string, string> | undefined,
): string | undefined {
  const value = cookies?.[REFRESH_TOKEN_COOKIE]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

export function readAccessTokenFromHandshake(cookieHeader: string | undefined): string | undefined {
  return readAccessTokenFromCookies(parseCookieHeader(cookieHeader))
}

export function readRefreshTokenFromHandshake(cookieHeader: string | undefined): string | undefined {
  return readRefreshTokenFromCookies(parseCookieHeader(cookieHeader))
}
