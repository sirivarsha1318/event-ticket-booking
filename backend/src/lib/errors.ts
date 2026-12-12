/**
 * An expected error that maps to an HTTP status code.
 * Services throw these; the error-handling middleware turns them into responses.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** 409: the request conflicts with existing data (e.g. duplicate email). */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message);
  }
}

/** 400: the request body is missing data or has invalid values. */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, message);
  }
}

/** 401: the caller is not authenticated (bad credentials, missing or invalid token). */
export class UnauthorizedError extends AppError {
  constructor(message: string) {
    super(401, message);
  }
}

/** 403: the caller is signed in but not allowed to do this. */
export class ForbiddenError extends AppError {
  constructor(message: string) {
    super(403, message);
  }
}

/** 404: the requested resource does not exist. */
export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, message);
  }
}
