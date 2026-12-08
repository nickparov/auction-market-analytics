import { readFileSync } from 'node:fs'
import { importSPKI, jwtVerify } from 'jose'

const SIGNING_ALGORITHM = 'RS256'

export type AccessTokenClaims = {
  userId: string
  sessionId: string
}

export class AccessTokenVerifier {
  private constructor(
    private readonly publicKey: Awaited<ReturnType<typeof importSPKI>>,
    private readonly issuer: string,
    private readonly audience: string,
  ) {}

  static async create(options: {
    publicKeyPem: string
    issuer: string
    audience: string
  }): Promise<AccessTokenVerifier> {
    const publicKey = await importSPKI(options.publicKeyPem, SIGNING_ALGORITHM)
    return new AccessTokenVerifier(publicKey, options.issuer, options.audience)
  }

  async verify(token: string): Promise<AccessTokenClaims> {
    const { payload } = await jwtVerify(token, this.publicKey, {
      algorithms: [SIGNING_ALGORITHM],
      issuer: this.issuer,
      audience: this.audience,
    })

    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') {
      throw new Error('Invalid access token claims')
    }

    return { userId: payload.sub, sessionId: payload.sid }
  }
}

export function readPublicKeyPem(env: NodeJS.ProcessEnv = process.env): string {
  const keyPath = env.JWT_PUBLIC_KEY_PATH
  if (keyPath) {
    return readFileSync(keyPath, 'utf8')
  }

  const inlineKey = env.JWT_PUBLIC_KEY
  if (inlineKey) {
    return inlineKey.replace(/\\n/g, '\n')
  }

  throw new Error('Set either JWT_PUBLIC_KEY_PATH or JWT_PUBLIC_KEY')
}
