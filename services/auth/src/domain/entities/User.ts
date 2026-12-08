export interface UserProfile {
  readonly email: string
  readonly displayName: string
  readonly pictureUrl: string
}

export class User {
  constructor(
    readonly id: string,
    readonly googleSubjectId: string,
    readonly email: string,
    readonly displayName: string,
    readonly pictureUrl: string,
  ) {}

  withProfile(profile: UserProfile): User {
    return new User(this.id, this.googleSubjectId, profile.email, profile.displayName, profile.pictureUrl)
  }
}
