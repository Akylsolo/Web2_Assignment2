import { randomUUID } from 'node:crypto';
import { calculateBookingCost } from '../lib/calculator.js';
import { appendHistoryRecord, getHistory } from '../lib/storage.js';
import { validateBookingInput } from '../lib/validate.js';
import { ValidationError } from '../services/errors.js';

const CALCULATOR_FIELDS = ['hourlyRate', 'startTime', 'endTime', 'memberType', 'equipment'];

/**
 * Renders the A1 booking cost calculator page (GET /calculator).
 * If calculation query parameters are present, validates them (400 on error)
 * and displays the calculated cost breakdown along with recent history.
 */
export async function showCalculatorPage(req, res) {
  const hasCalculationQuery = CALCULATOR_FIELDS.some(
    (field) => req.query[field] !== undefined
  );

  if (!hasCalculationQuery) {
    const prefillRate = Number(req.query.prefillRate);
    const defaultRate =
      Number.isFinite(prefillRate) && prefillRate >= 100 && prefillRate <= 1000000
        ? String(prefillRate)
        : '5000';

    const recentHistory = await getHistory({ limit: 10 });
    res.render('calculator', {
      pageTitle: 'Booking Cost Calculator — Variant 21',
      values: {
        hourlyRate: defaultRate,
        startTime: '09:00',
        endTime: '12:00',
        memberType: 'member',
        equipment: 'none',
      },
      errors: {},
      result: null,
      recentHistory,
    });
    return;
  }

  const validation = validateBookingInput(req.query);
  if (!validation.ok) {
    throw new ValidationError('Please fix the calculator errors below.', validation.errors);
  }

  const result = calculateBookingCost(validation.values);
  const record = {
    id: randomUUID(),
    input: validation.values,
    result,
    createdAt: new Date().toISOString(),
  };

  await appendHistoryRecord(record);
  const recentHistory = await getHistory({ limit: 10 });

  res.render('calculator', {
    pageTitle: 'Booking Cost Result — Variant 21',
    values: validation.values,
    errors: {},
    result,
    recentHistory,
  });
}

/**
 * JSON endpoint for the A1 booking cost calculator (GET /api/calculate).
 */
export async function calculateApi(req, res) {
  const validation = validateBookingInput(req.query);
  if (!validation.ok) {
    throw new ValidationError('Invalid booking calculation parameters.', validation.errors);
  }

  const result = calculateBookingCost(validation.values);
  const calculatedAt = new Date().toISOString();

  await appendHistoryRecord({
    id: randomUUID(),
    input: validation.values,
    result,
    createdAt: calculatedAt,
  });

  res.json({
    input: validation.values,
    result,
    calculatedAt,
  });
}
