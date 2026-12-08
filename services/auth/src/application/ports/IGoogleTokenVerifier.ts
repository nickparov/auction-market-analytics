export interface GoogleProfile {
  readonly subjectId: string
  readonly email: string
  readonly displayName: string
  readonly pictureUrl: string
}

export interface IGoogleTokenVerifier {
  /** @throws InvalidGoogleTokenError when the token cannot be verified */
  verify(idToken: string): Promise<GoogleProfile>
}
