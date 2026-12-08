const MILLISECONDS_PER_SECOND = 1000

export class SessionPolicy {
  constructor(private readonly refreshTokenTtlSeconds: number) {}

  refreshTokenExpiryFrom(moment: Date): Date {
    return new Date(moment.getTime() + this.refreshTokenTtlSeconds * MILLISECONDS_PER_SECOND)
  }
}
