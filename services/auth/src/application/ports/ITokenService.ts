export interface AccessTokenClaims {
  readonly userId: string
  readonly sessionId: string
}

export interface ITokenService {
  issueAccessToken(claims: AccessTokenClaims): Promise<string>
  /** @throws InvalidAccessTokenError when the token is malformed, expired or not signed by us */
  verifyAccessToken(token: string): Promise<AccessTokenClaims>
  generateRefreshToken(): string
  hashRefreshToken(refreshToken: string): string
}
