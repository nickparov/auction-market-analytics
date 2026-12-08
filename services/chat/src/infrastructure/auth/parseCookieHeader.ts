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

export function readAccessTokenFromHandshake(cookieHeader: string | undefined): string | undefined {
  return parseCookieHeader(cookieHeader).access_token
}
