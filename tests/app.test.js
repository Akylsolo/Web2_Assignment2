import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import app from '../app.js';

const ROOMS_PATH = resolve(process.cwd(), 'data', 'rooms.json');
const HISTORY_PATH = resolve(process.cwd(), 'data', 'history.json');

let roomsBackup = '';
let historyBackup = '';

before(async () => {
  roomsBackup = await readFile(ROOMS_PATH, 'utf8');
  historyBackup = await readFile(HISTORY_PATH, 'utf8');
});

after(async () => {
  await writeFile(ROOMS_PATH, roomsBackup, 'utf8');
  await writeFile(HISTORY_PATH, historyBackup, 'utf8');
});

describe('JSON API endpoints (Supertest)', () => {
  it('GET /api/rooms returns 200 and an array of at least 8 seeded rooms', async () => {
    const res = await request(app).get('/api/rooms');

    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /application\/json/);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length >= 8);
  });

  it('GET /api/rooms supports search (q), enum filter (roomType), and sorting', async () => {
    const res = await request(app).get(
      '/api/rooms?roomType=pod&sort=hourlyRate&order=asc'
    );

    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length >= 2);
    assert.ok(res.body.every((r) => r.roomType === 'pod'));
    assert.ok(res.body[0].hourlyRate <= res.body[1].hourlyRate);

    const searchRes = await request(app).get('/api/rooms?q=Muratbek');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.length, 1);
    assert.match(searchRes.body[0].description, /Muratbek Akyl/);
  });

  it('GET /api/rooms rejects invalid sort, order, or roomType with 400 JSON', async () => {
    const badSort = await request(app).get('/api/rooms?sort=hackField');
    assert.equal(badSort.status, 400);
    assert.equal(badSort.body.error, 'ValidationError');

    const badOrder = await request(app).get('/api/rooms?sort=name&order=sideways');
    assert.equal(badOrder.status, 400);

    const badType = await request(app).get('/api/rooms?roomType=villa');
    assert.equal(badType.status, 400);
  });

  it('GET /api/rooms/:id returns 200 for existing room and 404 NotFound JSON for missing id', async () => {
    const found = await request(app).get('/api/rooms/21000000-0000-4000-8000-000000000001');
    assert.equal(found.status, 200);
    assert.equal(found.body.roomNumber, 'A-101');

    const missing = await request(app).get('/api/rooms/non-existent-id');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error, 'NotFound');
    assert.ok(typeof missing.body.message === 'string');
  });

  it('GET /api/calculate returns A1 calculation result and 400 JSON for invalid query', async () => {
    const okRes = await request(app).get(
      '/api/calculate?hourlyRate=5000&startTime=09:00&endTime=11:00&memberType=guest&equipment=none'
    );
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.result.total, 12000);

    const badRes = await request(app).get(
      '/api/calculate?hourlyRate=50&startTime=10:00&endTime=10:30&memberType=vip&equipment=none'
    );
    assert.equal(badRes.status, 400);
    assert.equal(badRes.body.error, 'ValidationError');
  });

  it('GET /api/unknown-route returns 404 JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'NotFound');
  });
});

describe('HTML pages, CRUD (PRG), business rule, XSS escaping, and pagination', () => {
  it('GET /, /about, /calculator, and /rooms return 200 HTML', async () => {
    const home = await request(app).get('/');
    assert.equal(home.status, 200);
    assert.match(home.text, /Coworking &amp; Meeting Rooms/);

    const about = await request(app).get('/about');
    assert.equal(about.status, 200);
    assert.match(about.text, /Muratbek Akyl/);
    assert.match(about.text, /SE 2523/);

    const calc = await request(app).get('/calculator');
    assert.equal(calc.status, 200);

    const badCalc = await request(app).get('/calculator?hourlyRate=10');
    assert.equal(badCalc.status, 400);

    const paginated = await request(app).get('/rooms?page=1&limit=4&sort=name&order=asc');
    assert.equal(paginated.status, 200);
    assert.match(paginated.text, /Next/);
    assert.match(paginated.text, /sort=name/);
  });

  it('supports full POST -> 303 -> GET -> update -> delete lifecycle and escapes <script> tags', async () => {
    // 1. Validation error returns 400 and preserves entered values
    const invalidCreate = await request(app)
      .post('/rooms')
      .type('form')
      .send({
        roomNumber: 'X',
        name: 'KeepThisName',
        roomType: 'meeting',
        status: 'available',
        capacity: '0',
        hourlyRate: '5000',
        floor: '1',
        availableFrom: '2026-06-01',
      });
    assert.equal(invalidCreate.status, 400);
    assert.match(invalidCreate.text, /KeepThisName/);
    assert.match(invalidCreate.text, /Room Number must be at least 2 characters/);

    // 2. Duplicate roomNumber returns 409 Conflict
    const conflictCreate = await request(app)
      .post('/rooms')
      .type('form')
      .send({
        roomNumber: 'a-101',
        name: 'Duplicate Test',
        roomType: 'pod',
        status: 'available',
        capacity: '2',
        hourlyRate: '3000',
        floor: '1',
        availableFrom: '2026-06-01',
      });
    assert.equal(conflictCreate.status, 409);
    assert.match(conflictCreate.text, /already exists/i);

    // 3. Valid create with <script>alert(1)</script> returns 303 and escapes output
    const created = await request(app)
      .post('/rooms')
      .type('form')
      .send({
        roomNumber: 'Z-999',
        name: '<script>alert(1)</script>',
        roomType: 'meeting',
        status: 'available',
        capacity: '8',
        hourlyRate: '6000',
        floor: '4',
        availableFrom: '2026-06-15',
        amenities: 'Projector',
        description: 'XSS test room',
      });
    assert.equal(created.status, 303);
    const location = created.headers.location;
    assert.match(location, /^\/rooms\/[0-9a-f-]+\?msg=created$/);

    const details = await request(app).get(location);
    assert.equal(details.status, 200);
    assert.match(details.text, /Room created successfully/);
    assert.match(details.text, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(details.text, /<script>alert\(1\)<\/script>/);

    const createdId = location.split('/')[2].split('?')[0];

    // 4. Update returns 303
    const updated = await request(app)
      .post(`/rooms/${createdId}`)
      .type('form')
      .send({
        roomNumber: 'Z-999',
        name: 'Updated Safe Name',
        roomType: 'conference',
        status: 'occupied',
        capacity: '16',
        hourlyRate: '12000',
        floor: '4',
        availableFrom: '2026-07-01',
      });
    assert.equal(updated.status, 303);
    assert.equal(updated.headers.location, `/rooms/${createdId}?msg=updated`);

    // 5. Delete returns 303 and subsequent GET returns 404
    const deleted = await request(app).post(`/rooms/${createdId}/delete`);
    assert.equal(deleted.status, 303);
    assert.equal(deleted.headers.location, '/rooms?msg=deleted');

    const afterDelete = await request(app).get(`/rooms/${createdId}`);
    assert.equal(afterDelete.status, 404);
  });
});
