import { createHash, randomBytes } from 'node:crypto'
import { importPKCS8, importSPKI, jwtVerify, SignJWT } from 'jose'
import type { AccessTokenClaims, ITokenService } from '../../application/ports/ITokenService.js'
import { InvalidAccessTokenError } from '../../domain/errors/AuthErrors.js'

const SIGNING_ALGORITHM = 'RS256'
const REFRESH_TOKEN_BYTES = 48

type SigningKey = Awaited<ReturnType<typeof importPKCS8>>

export interface JoseTokenServiceSettings {
  readonly issuer: string
  readonly audience: string
  readonly accessTokenTtlSeconds: number
}

export interface JoseTokenServicePems extends JoseTokenServiceSettings {
  readonly privateKeyPem: string
  readonly publicKeyPem: string
}

interface JoseTokenServiceOptions extends JoseTokenServiceSettings {
  readonly privateKey: SigningKey
  readonly publicKey: SigningKey
}

export class JoseTokenService implements ITokenService {
  static async fromPem(options: JoseTokenServicePems): Promise<JoseTokenService> {
    return new JoseTokenService({
      privateKey: await importPKCS8(options.privateKeyPem, SIGNING_ALGORITHM),
      publicKey: await importSPKI(options.publicKeyPem, SIGNING_ALGORITHM),
      issuer: options.issuer,
      audience: options.audience,
      accessTokenTtlSeconds: options.accessTokenTtlSeconds,
    })
  }

  constructor(private readonly options: JoseTokenServiceOptions) {}

  async issueAccessToken(claims: AccessTokenClaims): Promise<string> {
    return new SignJWT({ sid: claims.sessionId })
      .setProtectedHeader({ alg: SIGNING_ALGORITHM })
      .setSubject(claims.userId)
      .setIssuer(this.options.issuer)
      .setAudience(this.options.audience)
      .setIssuedAt()
      .setExpirationTime(`${this.options.accessTokenTtlSeconds}s`)
      .sign(this.options.privateKey)
  }

  async verifyAccessToken(token: string): Promise<AccessTokenClaims> {
    try {
      const { payload } = await jwtVerify(token, this.options.publicKey, {
        algorithms: [SIGNING_ALGORITHM],
        issuer: this.options.issuer,
        audience: this.options.audience,
      })

      if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') {
        throw new InvalidAccessTokenError()
      }

      return { userId: payload.sub, sessionId: payload.sid }
    } catch {
      throw new InvalidAccessTokenError()
    }
  }

  generateRefreshToken(): string {
    return randomBytes(REFRESH_TOKEN_BYTES).toString('base64url')
  }

  hashRefreshToken(refreshToken: string): string {
    return createHash('sha256').update(refreshToken).digest('hex')
  }
}
