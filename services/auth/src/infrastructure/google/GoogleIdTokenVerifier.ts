import { OAuth2Client } from 'google-auth-library'
import type { GoogleProfile, IGoogleTokenVerifier } from '../../application/ports/IGoogleTokenVerifier.js'
import { InvalidGoogleTokenError } from '../../domain/errors/AuthErrors.js'

export class GoogleIdTokenVerifier implements IGoogleTokenVerifier {
  private readonly oauthClient = new OAuth2Client()

  constructor(private readonly googleClientId: string) {}

  async verify(idToken: string): Promise<GoogleProfile> {
    const payload = await this.verifyPayload(idToken)

    if (!payload?.sub || !payload.email) {
      throw new InvalidGoogleTokenError('Google ID token is missing subject or email')
    }

    return {
      subjectId: payload.sub,
      email: payload.email,
      displayName: payload.name ?? payload.email,
      pictureUrl: payload.picture ?? '',
    }
  }

  private async verifyPayload(idToken: string) {
    try {
      const ticket = await this.oauthClient.verifyIdToken({
        idToken,
        audience: this.googleClientId,
      })
      return ticket.getPayload()
    } catch {
      throw new InvalidGoogleTokenError()
    }
  }
}
