export {
  AccessTokenExpiredError,
  AccessTokenVerifier,
  readPublicKeyPem,
  type AccessTokenClaims,
} from './AccessTokenVerifier.js'
export {
  AuthCookieWriter,
  type AuthCookieWriterSettings,
  type CookieSameSite,
  type IssuedTokens,
} from './AuthCookieWriter.js'
export {
  AuthRefreshClient,
  AuthRefreshError,
  INTERNAL_SERVICE_HEADER,
  type AuthRefreshClientOptions,
} from './AuthRefreshClient.js'
export {
  authenticateCredentials,
  authenticateCredentialsAndSetCookies,
  type AuthenticateCredentialsInput,
} from './authenticateCredentials.js'
export {
  applySocketAuth,
  getSocketUserId,
  type AuthenticatedSocketData,
  type SocketAuthDeps,
} from './applySocketAuth.js'
export {
  createRequireAuth,
  type AuthenticatedRequest,
  type RequireAuthDeps,
} from './createRequireAuth.js'
export {
  parseCookieHeader,
  readAccessTokenFromCookies,
  readAccessTokenFromHandshake,
  readRefreshTokenFromCookies,
  readRefreshTokenFromHandshake,
} from './parseCookieHeader.js'
export { UnauthorizedError } from './UnauthorizedError.js'
