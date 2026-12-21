import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { roomSchema } from '../lib/room-schema.js';
import { validate, validateAgainstSchema } from '../middlewares/validate.js';
import { ValidationError } from '../services/errors.js';

describe('validate(schema) middleware and validateAgainstSchema helper', () => {
  it('accepts valid room data and normalizes numeric types', () => {
    const res = validateAgainstSchema(roomSchema, {
      roomNumber: ' E-501 ',
      name: ' Innovation Lab ',
      roomType: 'meeting',
      status: 'available',
      capacity: '10',
      hourlyRate: '7500.50',
      floor: '5',
      availableFrom: '2026-06-01',
      amenities: 'Whiteboard, TV',
      description: 'Corner meeting room',
    });

    assert.equal(res.ok, true);
    assert.deepStrictEqual(res.errors, {});
    assert.equal(res.values.roomNumber, 'E-501');
    assert.equal(res.values.capacity, 10);
    assert.equal(res.values.hourlyRate, 7500.5);
    assert.equal(res.values.floor, 5);
  });

  it('collects all errors across string, integer, number, date, and enum fields', () => {
    const res = validateAgainstSchema(roomSchema, {
      roomNumber: 'A',
      name: '',
      roomType: 'penthouse',
      status: '',
      capacity: '4.5',
      hourlyRate: '100',
      floor: '0',
      availableFrom: '2026-02-30',
    });

    assert.equal(res.ok, false);
    assert.ok(res.errors.roomNumber);
    assert.ok(res.errors.name);
    assert.ok(res.errors.roomType);
    assert.ok(res.errors.status);
    assert.ok(res.errors.capacity);
    assert.ok(res.errors.hourlyRate);
    assert.ok(res.errors.floor);
    assert.ok(res.errors.availableFrom);
  });

  it('enforces date min/max boundaries', () => {
    const tooEarly = validateAgainstSchema(
      { d: { type: 'date', required: true, min: '2025-01-01', max: '2030-12-31' } },
      { d: '2019-12-31' }
    );
    const tooLate = validateAgainstSchema(
      { d: { type: 'date', required: true, min: '2025-01-01', max: '2030-12-31' } },
      { d: '2031-01-01' }
    );

    assert.equal(tooEarly.ok, false);
    assert.match(tooEarly.errors.d, /on or after/);
    assert.equal(tooLate.ok, false);
    assert.match(tooLate.errors.d, /on or before/);
  });

  it('calls next(ValidationError) when Express validate(schema) middleware fails', () => {
    const middleware = validate(roomSchema);
    const req = { body: { roomNumber: '', name: 'X' } };
    let capturedErr = null;

    middleware(req, {}, (err) => {
      capturedErr = err;
    });

    assert.ok(capturedErr instanceof ValidationError);
    assert.ok(capturedErr.details.roomNumber);
    assert.ok(capturedErr.details.name);
  });

  it('populates req.validatedBody and calls next() without error when valid', () => {
    const middleware = validate(roomSchema);
    const req = {
      body: {
        roomNumber: 'E-502',
        name: 'Test Room',
        roomType: 'pod',
        status: 'available',
        capacity: '2',
        hourlyRate: '2000',
        floor: '5',
        availableFrom: '2026-07-01',
      },
    };
    let capturedErr = 'not-called';

    middleware(req, {}, (err) => {
      capturedErr = err;
    });

    assert.equal(capturedErr, undefined);
    assert.equal(req.validatedBody.capacity, 2);
    assert.equal(req.validatedBody.roomNumber, 'E-502');
  });
});
