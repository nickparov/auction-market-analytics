import { describe, expect, it, vi } from 'vitest'
import type { NextFunction, Request, Response } from 'express'
import { InvalidRefreshTokenError } from '../../domain/errors/AuthErrors.js'
import {
  createInternalAuthRoutes,
  INTERNAL_SERVICE_HEADER,
} from './createInternalAuthRoutes.js'
import type { IAuthCookieJar } from './IAuthCookieJar.js'

function findRefreshHandler(router: ReturnType<typeof createInternalAuthRoutes>) {
  const layer = router.stack.find(
    (entry) => entry.route?.path === '/internal/v1/auth/refresh' && entry.route.methods.post,
  )
  if (!layer?.route) {
    throw new Error('refresh route not found')
  }
  return layer.route.stack.map((stackLayer) => stackLayer.handle)
}

function mockResponse() {
  const response = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    status(code: number) {
      this.statusCode = code
      return this
    },
    json(payload: unknown) {
      this.body = payload
      return this
    },
    append() {
      return this
    },
    cookie() {
      return this
    },
  }
  return response as typeof response & Response
}

describe('createInternalAuthRoutes', () => {
  const cookieJar: IAuthCookieJar = {
    setTokens: vi.fn(),
    clearTokens: vi.fn(),
    readAccessToken: vi.fn(),
    readRefreshToken: vi.fn(() => 'refresh-token'),
  }

  it('returns rotated tokens when secret and refresh cookie are valid', async () => {
    const refreshSession = {
      execute: vi.fn(async () => ({
        user: { id: 'u1' },
        tokens: { accessToken: 'access', refreshToken: 'next-refresh' },
      })),
    }
    const handlers = findRefreshHandler(
      createInternalAuthRoutes({
        refreshSession: refreshSession as never,
        cookieJar,
        internalServiceSecret: 'secret',
      }),
    )
    const request = {
      header: (name: string) => (name === INTERNAL_SERVICE_HEADER ? 'secret' : undefined),
      cookies: { refresh_token: 'refresh-token' },
    } as unknown as Request
    const response = mockResponse()

    await runHandlers(handlers, request, response)

    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({
      accessToken: 'access',
      refreshToken: 'next-refresh',
    })
    expect(cookieJar.setTokens).toHaveBeenCalled()
  })

  it('rejects missing internal secret', async () => {
    const handlers = findRefreshHandler(
      createInternalAuthRoutes({
        refreshSession: { execute: vi.fn() } as never,
        cookieJar,
        internalServiceSecret: 'secret',
      }),
    )
    const request = {
      header: () => undefined,
      cookies: { refresh_token: 'refresh-token' },
    } as unknown as Request
    const response = mockResponse()

    await runHandlers(handlers, request, response)

    expect(response.statusCode).toBe(401)
  })

  it('rejects when AuthSession refresh fails', async () => {
    const refreshSession = {
      execute: vi.fn(async () => {
        throw new InvalidRefreshTokenError()
      }),
    }
    const handlers = findRefreshHandler(
      createInternalAuthRoutes({
        refreshSession: refreshSession as never,
        cookieJar,
        internalServiceSecret: 'secret',
      }),
    )
    const request = {
      header: (name: string) => (name === INTERNAL_SERVICE_HEADER ? 'secret' : undefined),
      cookies: { refresh_token: 'refresh-token' },
    } as unknown as Request
    const response = mockResponse()

    await runHandlers(handlers, request, response)

    expect(response.statusCode).toBe(401)
  })
})

async function runHandlers(
  handlers: Array<(req: Request, res: Response, next: NextFunction) => unknown>,
  request: Request,
  response: Response,
): Promise<void> {
  let index = 0
  const next: NextFunction = async (error?: unknown) => {
    if (error) {
      throw error
    }
    const handler = handlers[index]
    index += 1
    if (!handler) {
      return
    }
    await handler(request, response, next)
  }
  await next()
}
