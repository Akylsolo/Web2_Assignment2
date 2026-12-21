/**
 * Domain-level validation error (mapped to HTTP 400 in error-handler middleware).
 */
export class ValidationError extends Error {
  constructor(message = 'Validation failed', details = {}) {
    super(message);
    this.name = 'ValidationError';
    this.details = details;
  }
}

/**
 * Domain-level missing resource error (mapped to HTTP 404 in error-handler middleware).
 */
export class NotFoundError extends Error {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

/**
 * Domain-level business conflict error (mapped to HTTP 409 in error-handler middleware).
 */
export class ConflictError extends Error {
  constructor(message = 'Conflict with existing resource', details = {}) {
    super(message);
    this.name = 'ConflictError';
    this.details = details;
  }
}
