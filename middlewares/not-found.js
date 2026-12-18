import { NotFoundError } from '../services/errors.js';

/**
 * Catch-all 404 middleware placed after all routes and before the central error handler.
 */
export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route ${req.originalUrl} was not found.`));
}
