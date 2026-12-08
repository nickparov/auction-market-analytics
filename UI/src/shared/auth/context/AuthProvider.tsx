import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AuthApiClient } from '../../../application/auth/AuthApiClient'
import { clearApiAuth, configureApiAuth } from '../../../application/http/apiFetch'
import type { AuthUser } from '../../../domain/auth/AuthUser'
import { redirectToLogin } from '../navigation/loginRedirect'
import { AuthContext } from './AuthContext'

type AuthProviderProps = {
  authApiClient: AuthApiClient
  children: ReactNode
}

export function AuthProvider({ authApiClient, children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      try {
        const currentUser = await authApiClient.getMe()
        if (!cancelled) {
          setUser(currentUser)
        }
      } catch {
        if (!cancelled) {
          setUser(null)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void restoreSession()

    return () => {
      cancelled = true
    }
  }, [authApiClient])

  // Wire the shared apiFetch 401 path: one refresh, then clear session + go to login.
  useEffect(() => {
    configureApiAuth({
      tryRefresh: async () => {
        try {
          const nextUser = await authApiClient.refreshSession()
          setUser(nextUser)
          return true
        } catch {
          return false
        }
      },
      onUnauthorized: () => {
        setUser(null)
        void authApiClient.logout().catch(() => undefined)
        redirectToLogin(window.location.pathname)
      },
    })

    return () => {
      clearApiAuth()
    }
  }, [authApiClient])

  const login = useCallback(
    async (idToken: string) => {
      const nextUser = await authApiClient.loginWithGoogle(idToken)
      setUser(nextUser)
    },
    [authApiClient],
  )

  const logout = useCallback(async () => {
    try {
      await authApiClient.logout()
    } finally {
      setUser(null)
    }
  }, [authApiClient])

  const refreshSession = useCallback(async () => {
    const nextUser = await authApiClient.refreshSession()
    setUser(nextUser)
  }, [authApiClient])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      logout,
      refreshSession,
    }),
    [user, isLoading, login, logout, refreshSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
