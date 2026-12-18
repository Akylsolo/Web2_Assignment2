import { ValidationError } from '../services/errors.js';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const INTEGER_PATTERN = /^-?\d+$/;

/**
 * Checks whether a YYYY-MM-DD string represents a valid calendar date.
 * @param {string} value
 * @returns {boolean}
 */
function isValidCalendarDate(value) {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validates a plain payload object against a schema definition.
 * Supports string, number, integer, date, enum, required, min, and max.
 * Collects all field error messages at once.
 *
 * @param {Record<string, object>} schema
 * @param {Record<string, unknown>} payload
 * @returns {{ ok: boolean, values: Record<string, unknown>, errors: Record<string, string> }}
 */
export function validateAgainstSchema(schema, payload = {}) {
  const source = payload && typeof payload === 'object' ? payload : {};
  const errors = {};
  const values = {};

  for (const [field, rules] of Object.entries(schema)) {
    const label = rules.label || field;
    const raw = source[field];
    const trimmed =
      raw === undefined || raw === null ? '' : String(raw).trim();

    if (trimmed === '') {
      if (rules.required) {
        errors[field] = `${label} is required.`;
      } else {
        values[field] = rules.type === 'string' ? '' : null;
      }
      continue;
    }

    switch (rules.type) {
      case 'string': {
        if (rules.min !== undefined && trimmed.length < rules.min) {
          errors[field] = `${label} must be at least ${rules.min} characters.`;
        } else if (rules.max !== undefined && trimmed.length > rules.max) {
          errors[field] = `${label} must be at most ${rules.max} characters.`;
        } else {
          values[field] = trimmed;
        }
        break;
      }

      case 'number': {
        const parsed = Number(trimmed);
        if (!Number.isFinite(parsed)) {
          errors[field] = `${label} must be a valid number.`;
        } else if (rules.min !== undefined && parsed < rules.min) {
          errors[field] = `${label} must be at least ${rules.min}.`;
        } else if (rules.max !== undefined && parsed > rules.max) {
          errors[field] = `${label} must be at most ${rules.max}.`;
        } else {
          values[field] = parsed;
        }
        break;
      }

      case 'integer': {
        const parsed = Number(trimmed);
        if (!INTEGER_PATTERN.test(trimmed) || !Number.isSafeInteger(parsed)) {
          errors[field] = `${label} must be a whole integer.`;
        } else if (rules.min !== undefined && parsed < rules.min) {
          errors[field] = `${label} must be at least ${rules.min}.`;
        } else if (rules.max !== undefined && parsed > rules.max) {
          errors[field] = `${label} must be at most ${rules.max}.`;
        } else {
          values[field] = parsed;
        }
        break;
      }

      case 'date': {
        if (!isValidCalendarDate(trimmed)) {
          errors[field] = `${label} must be a valid date (YYYY-MM-DD).`;
        } else if (rules.min !== undefined && trimmed < rules.min) {
          errors[field] = `${label} must be on or after ${rules.min}.`;
        } else if (rules.max !== undefined && trimmed > rules.max) {
          errors[field] = `${label} must be on or before ${rules.max}.`;
        } else {
          values[field] = trimmed;
        }
        break;
      }

      case 'enum': {
        const allowed = Array.isArray(rules.values) ? rules.values : [];
        if (!allowed.includes(trimmed)) {
          errors[field] = `${label} must be one of: ${allowed.join(', ')}.`;
        } else {
          values[field] = trimmed;
        }
        break;
      }

      default: {
        values[field] = trimmed;
      }
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    values,
    errors,
  };
}

/**
 * Middleware factory that validates req.body against the given schema.
 * Collects all field errors and passes a ValidationError to next(err).
 *
 * @param {Record<string, object>} schema
 */
export function validate(schema) {
  return function validateMiddleware(req, _res, next) {
    const result = validateAgainstSchema(schema, req.body);

    if (!result.ok) {
      next(new ValidationError('Please fix the validation errors below.', result.errors));
      return;
    }

    req.validatedBody = result.values;
    next();
  };
}
