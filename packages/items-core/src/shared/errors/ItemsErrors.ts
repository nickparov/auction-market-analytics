export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message)
    this.name = 'ForbiddenError'
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message)
    this.name = 'NotFoundError'
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export class UnsupportedMediaTypeError extends Error {
  constructor(message = 'Unsupported media type') {
    super(message)
    this.name = 'UnsupportedMediaTypeError'
  }
}

export class PayloadTooLargeError extends Error {
  constructor(message = 'Payload too large') {
    super(message)
    this.name = 'PayloadTooLargeError'
  }
}
