import type { Server } from 'node:http'
import { MongoAuthSessionRepository } from './infrastructure/persistence/MongoAuthSessionRepository.js'
import { MongoUserRepository } from './infrastructure/persistence/MongoUserRepository.js'
import { SessionPolicy } from './application/ports/SessionPolicy.js'
import { AuthenticateWithGoogle } from './application/useCases/authenticateWithGoogle/index.js'
import { GetCurrentUser } from './application/useCases/getCurrentUser/index.js'
import { LogoutUser } from './application/useCases/logoutUser/index.js'
import { RefreshSession } from './application/useCases/refreshSession/index.js'
import type { AppConfig } from './infrastructure/config/AppConfig.js'
import { AuthCookieJar } from './infrastructure/cookies/AuthCookieJar.js'
import { connectMongo } from './infrastructure/database/connectMongo.js'
import { GoogleIdTokenVerifier } from './infrastructure/google/GoogleIdTokenVerifier.js'
import { createAuthRoutes } from './infrastructure/http/createAuthRoutes.js'
import { createHttpApp } from './infrastructure/http/createHttpApp.js'
import { createInternalAuthRoutes } from './infrastructure/http/createInternalAuthRoutes.js'
import { UuidGenerator } from './infrastructure/ids/UuidGenerator.js'
import { JoseTokenService } from './infrastructure/jwt/JoseTokenService.js'

export interface AuthService {
  listen(): Promise<Server>
  close(): Promise<void>
}

export async function composeAuthService(config: AppConfig): Promise<AuthService> {
  const mongoConnection = await connectMongo(config.mongo.url, config.mongo.dbName)

  const userRepository = new MongoUserRepository()
  const authSessionRepository = new MongoAuthSessionRepository()
  const tokenService = await JoseTokenService.fromPem(config.jwt)
  const googleTokenVerifier = new GoogleIdTokenVerifier(config.googleClientId)
  const idGenerator = new UuidGenerator()
  const sessionPolicy = new SessionPolicy(config.jwt.refreshTokenTtlSeconds)

  const cookieJar = new AuthCookieJar({
    secure: config.cookies.secure,
    sameSite: config.cookies.sameSite,
    accessTokenTtlSeconds: config.jwt.accessTokenTtlSeconds,
    refreshTokenTtlSeconds: config.jwt.refreshTokenTtlSeconds,
  })

  const authenticateWithGoogle = new AuthenticateWithGoogle(
    googleTokenVerifier,
    userRepository,
    authSessionRepository,
    tokenService,
    idGenerator,
    sessionPolicy,
  )
  const refreshSession = new RefreshSession(
    userRepository,
    authSessionRepository,
    tokenService,
    sessionPolicy,
  )
  const getCurrentUser = new GetCurrentUser(
    userRepository,
    authSessionRepository,
    tokenService,
  )
  const logoutUser = new LogoutUser(authSessionRepository, tokenService)

  const app = createHttpApp({
    authRouter: createAuthRoutes(
      {
        authenticateWithGoogle,
        getCurrentUser,
        refreshSession,
        logoutUser,
      },
      cookieJar,
    ),
    internalAuthRouter: createInternalAuthRoutes({
      refreshSession,
      cookieJar,
      internalServiceSecret: config.internalServiceSecret,
    }),
    trustProxy: config.trustProxy,
  })

  let httpServer: Server | undefined

  return {
    listen: () =>
      new Promise((resolve) => {
        httpServer = app.listen(config.port, () => resolve(httpServer as Server))
      }),
    close: async () => {
      await new Promise<void>((resolve) => {
        if (!httpServer) {
          resolve()
          return
        }
        httpServer.close(() => resolve())
      })
      await mongoConnection.close()
    },
  }
}
