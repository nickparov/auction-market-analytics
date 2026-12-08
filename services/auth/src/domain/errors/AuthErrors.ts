export class InvalidGoogleTokenError extends Error {
  constructor(message = 'Invalid Google ID token') {
    super(message)
    this.name = 'InvalidGoogleTokenError'
  }
}

export class InvalidAccessTokenError extends Error {
  constructor(message = 'Invalid or expired access token') {
    super(message)
    this.name = 'InvalidAccessTokenError'
  }
}

export class InvalidRefreshTokenError extends Error {
  constructor(message = 'Invalid or expired refresh token') {
    super(message)
    this.name = 'InvalidRefreshTokenError'
  }
}

export class UserNotFoundError extends Error {
  constructor(message = 'User not found') {
    super(message)
    this.name = 'UserNotFoundError'
  }
}
