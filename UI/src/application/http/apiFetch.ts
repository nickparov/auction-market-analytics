import { UnauthorizedError } from './UnauthorizedError'

type ApiAuthHandlers = {
  tryRefresh: () => Promise<boolean>
  onUnauthorized: () => void
}

let handlers: ApiAuthHandlers | null = null
let refreshInFlight: Promise<boolean> | null = null

// AuthProvider registers these so infrastructure fetch stays React-agnostic.
export function configureApiAuth(next: ApiAuthHandlers): void {
  handlers = next
}

export function clearApiAuth(): void {
  handlers = null
  refreshInFlight = null
}

function isAuthUrl(input: RequestInfo | URL): boolean {
  const raw =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url
  return raw.includes('/v1/auth/')
}

async function attemptRefresh(): Promise<boolean> {
  if (!handlers) {
    return false
  }
  if (!refreshInFlight) {
    refreshInFlight = handlers
      .tryRefresh()
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

// Shared 401 recovery for fetch and XHR upload: one refresh, then either retry or logout.
export async function recoverFromUnauthorized(): Promise<boolean> {
  const refreshed = await attemptRefresh()
  if (refreshed) {
    return true
  }
  handlers?.onUnauthorized()
  return false
}

export function notifyUnauthorized(): void {
  handlers?.onUnauthorized()
}

// Authenticated fetch: credentials always included; 401 → refresh once → retry or logout.
export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const requestInit: RequestInit = {
    ...init,
    credentials: 'include',
  }

  const response = await fetch(input, requestInit)
  if (response.status !== 401 || isAuthUrl(input)) {
    return response
  }

  const refreshed = await attemptRefresh()
  if (!refreshed) {
    handlers?.onUnauthorized()
    throw new UnauthorizedError()
  }

  const retry = await fetch(input, requestInit)
  if (retry.status === 401) {
    handlers?.onUnauthorized()
    throw new UnauthorizedError()
  }
  return retry
}
