import {
  ROOM_STATUSES,
  ROOM_STATUS_LABELS,
  ROOM_TYPES,
  ROOM_TYPE_LABELS,
  roomSchema,
} from '../lib/room-schema.js';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../services/errors.js';

const STATUS_TITLES = {
  400: 'Bad Request',
  404: 'Not Found',
  409: 'Conflict',
  500: 'Internal Server Error',
};

/**
 * Maps domain errors to HTTP status codes in the HTTP transport layer.
 * @param {Error} err
 * @returns {number}
 */
function resolveStatusCode(err) {
  if (err instanceof ValidationError) return 400;
  if (err instanceof NotFoundError) return 404;
  if (err instanceof ConflictError) return 409;
  if (err && [400, 404, 409].includes(err.statusCode)) return err.statusCode;
  return 500;
}

/**
 * Central Express 5 error-handling middleware (must keep 4 parameters).
 * Sends JSON for /api/* routes and rendered EJS pages for HTML routes.
 */
export function errorHandler(err, req, res, _next) {
  const statusCode = resolveStatusCode(err);
  const isApi = req.originalUrl.startsWith('/api/');

  let message = err?.message || STATUS_TITLES[statusCode];
  if (statusCode === 500) {
    console.error(err?.stack || err);
    message = 'An unexpected server error occurred. Please try again later.';
  }

  if (isApi) {
    if (statusCode === 404) {
      res.status(404).json({
        error: 'NotFound',
        message,
      });
      return;
    }

    const errorCode =
      statusCode === 400
        ? 'ValidationError'
        : statusCode === 409
          ? 'Conflict'
          : 'InternalServerError';

    const body = { error: errorCode, message };
    if (err?.details && Object.keys(err.details).length > 0) {
      body.details = err.details;
    }

    res.status(statusCode).json(body);
    return;
  }

  // Re-render the room form with entered values and error messages on POST 400 / 409
  const isRoomFormPost =
    (statusCode === 400 || statusCode === 409) &&
    req.method === 'POST' &&
    (req.path === '/rooms' || /^\/rooms\/[^/]+$/.test(req.path));

  if (isRoomFormPost) {
    const isEdit = Boolean(req.item);
    const errors =
      err?.details && Object.keys(err.details).length > 0
        ? err.details
        : { form: message };

    res.status(statusCode).render('rooms/form', {
      pageTitle: isEdit ? `Edit ${req.item.roomNumber} — Validation Error` : 'New Room — Validation Error',
      mode: isEdit ? 'edit' : 'create',
      action: isEdit ? `/rooms/${req.item.id}` : '/rooms',
      room: { ...(req.item || {}), ...(req.body || {}) },
      errors,
      formError: message,
      schema: roomSchema,
      roomTypes: ROOM_TYPES,
      roomStatuses: ROOM_STATUSES,
      roomTypeLabels: ROOM_TYPE_LABELS,
      roomStatusLabels: ROOM_STATUS_LABELS,
    });
    return;
  }

  // Re-render the calculator view with 400 errors on invalid calculator query input
  if (statusCode === 400 && req.path === '/calculator') {
    res.status(400).render('calculator', {
      pageTitle: 'Validation Error — Booking Cost Calculator',
      values: {
        hourlyRate: req.query.hourlyRate ?? '',
        startTime: req.query.startTime ?? '',
        endTime: req.query.endTime ?? '',
        memberType: req.query.memberType ?? '',
        equipment: req.query.equipment ?? '',
      },
      errors: err?.details || { form: message },
      result: null,
      recentHistory: [],
    });
    return;
  }

  res.status(statusCode).render('error', {
    pageTitle: `${statusCode} ${STATUS_TITLES[statusCode] || 'Error'}`,
    statusCode,
    title: STATUS_TITLES[statusCode] || 'Error',
    message,
  });
}
