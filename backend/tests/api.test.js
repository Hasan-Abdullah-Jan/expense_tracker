// Runs against a real MongoDB server. Set TEST_MONGODB_URI to one you can write
// to. Only a separate database named hisaab_test is used, and it is wiped.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import request from 'supertest';

if (!process.env.TEST_MONGODB_URI) {
  throw new Error('Set TEST_MONGODB_URI to run the tests.');
}
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI;
process.env.MONGODB_DB = 'hisaab_test';
process.env.CORS_ORIGIN = 'https://hisaab.example/, http://localhost:5173';

const { default: app } = await import('../src/app.js');
const { closeConnection, getExpenses } = await import('../src/db/connection.js');

const URL = '/api/expenses';
const MISSING = '000000000000000000000000';
const valid = { title: 'Groceries', amount: 1250.5, category: 'Food', date: '2026-01-15', type: 'Expense' };
const add = async (overrides) =>
  (await request(app).post(URL).send({ ...valid, ...overrides }).expect(201)).body;

let expenses;
before(async () => {
  await (await getExpenses()).drop();
  await closeConnection();
  // Simultaneous first requests must not trip over each other.
  [expenses] = await Promise.all([getExpenses(), getExpenses()]);
});
beforeEach(() => expenses.deleteMany({}));
after(closeConnection);

test('GET all returns 200 and an empty array when there is no data', async () => {
  const res = await request(app).get(URL).expect(200);
  assert.deepEqual(res.body, []);
});

test('POST creates a record: 201, trimmed title, numeric amount, unshifted date', async () => {
  const res = await request(app).post(URL).send({ ...valid, title: '  Groceries ' }).expect(201);
  const { id, createdAt, updatedAt, ...rest } = res.body;
  assert.deepEqual(rest, valid);
  assert.ok(createdAt && updatedAt);
  assert.equal(res.headers.location, `${URL}/${id}`);
});

test('GET all returns the newest date first', async () => {
  await add({ title: 'old', date: '2025-01-01' });
  await add({ title: 'new', date: '2026-01-01' });
  const res = await request(app).get(URL).expect(200);
  assert.deepEqual(res.body.map((e) => e.title), ['new', 'old']);
});

test('GET all filters by category, type and literal search text', async () => {
  await add({ title: 'Bus 50% off', category: 'Travel' });
  await add({ title: 'Salary', category: 'Other', type: 'Income' });
  const titles = async (q) => (await request(app).get(URL + q).expect(200)).body.map((e) => e.title);
  assert.deepEqual(await titles('?category=Travel'), ['Bus 50% off']);
  assert.deepEqual(await titles('?type=Income'), ['Salary']);
  assert.deepEqual(await titles('?search=SAL'), ['Salary']);
  assert.deepEqual(await titles('?search=%25'), ['Bus 50% off']);
  await request(app).get(`${URL}?category=Nope`).expect(400);
  await request(app).get(`${URL}?category=Food&category=Bills`).expect(400);
});

test('GET all filters by date range, both ends included', async () => {
  for (const date of ['2026-01-01', '2026-01-15', '2026-01-31', '2026-02-01']) await add({ date });
  const count = async (q) => (await request(app).get(URL + q).expect(200)).body.length;
  assert.equal(await count('?from=2026-01-15'), 3);
  assert.equal(await count('?from=2026-01-01&to=2026-01-31'), 3);
  await request(app).get(`${URL}?from=2026-02-30`).expect(400);
  await request(app).get(`${URL}?from=2026-02-01&to=2026-01-01`).expect(400);
});

test('GET summary adds up exactly and respects filters', async () => {
  const empty = await request(app).get(`${URL}/summary`).expect(200);
  assert.deepEqual(empty.body, {
    totalIncome: 0, totalExpense: 0, balance: 0, count: 0,
    expenseByCategory: { Food: 0, Travel: 0, Bills: 0, Other: 0 },
  });
  await add({ amount: 1000, type: 'Income', category: 'Other' });
  await add({ amount: 0.1 });
  await add({ amount: 0.2 });
  await add({ amount: 50, category: 'Travel', date: '2025-06-01' });
  const all = (await request(app).get(`${URL}/summary`).expect(200)).body;
  assert.equal(all.totalExpense, 50.3);
  assert.equal(all.balance, 949.7);
  assert.deepEqual(all.expenseByCategory, { Food: 0.3, Travel: 50, Bills: 0, Other: 0 });
  assert.equal((await request(app).get(`${URL}/summary?from=2026-01-01`)).body.balance, 999.7);
  await request(app).get(`${URL}/summary?type=nope`).expect(400);
});

test('GET one returns 200, or 404 when the id cannot match', async () => {
  const { id } = await add();
  assert.equal((await request(app).get(`${URL}/${id}`).expect(200)).body.id, id);
  for (const bad of [MISSING, '9999', 'abc', '-1', 'zzzzzzzzzzzzzzzzzzzzzzzz', `${id}0`]) {
    const res = await request(app).get(`${URL}/${bad}`).expect(404);
    assert.equal(res.body.message, 'Expense not found');
  }
});

test('POST returns 400 and names every missing field', async () => {
  const res = await request(app).post(URL).send({}).expect(400);
  assert.deepEqual(Object.keys(res.body.errors).sort(), ['amount', 'category', 'date', 'title', 'type']);
  assert.equal(res.body.errors.title, 'Title is required');
});

test('POST rejects each kind of invalid value with 400', async () => {
  const cases = {
    title: ['', '   ', null, 5, 'x'.repeat(101), 'a\u0000b'],
    amount: ['', null, 0, -5, 'abc', '12abc', '0x10', true, [5], 1.234, 1e12],
    category: ['', 'food', 'Rent', ['Food'], 'constructor'],
    date: ['', 'tomorrow', '2026-02-30', '2026-13-01', '15-01-2026', 20260115, '9999-01-01'],
    type: ['', 'income', 'Transfer', {}],
  };
  for (const [field, values] of Object.entries(cases)) {
    for (const value of values) {
      const res = await request(app).post(URL).send({ ...valid, [field]: value });
      assert.equal(res.status, 400, `${field}=${JSON.stringify(value)} gave ${res.status}`);
      assert.ok(res.body.errors[field]);
    }
  }
  assert.equal((await request(app).get(URL)).body.length, 0);
});

test('Amounts such as 0.07 and 1.15 survive the two-decimal check', async () => {
  for (const amount of [0.01, 0.07, 1.15, 4.35, 99999999.99]) {
    assert.equal((await add({ amount })).amount, amount);
  }
});

test('Malformed JSON, a non-object body and an empty body return 400', async () => {
  const res = await request(app).post(URL).type('json').send('{"title":').expect(400);
  assert.equal(res.body.message, 'Request body is not valid JSON');
  await request(app).post(URL).send([valid]).expect(400);
  await request(app).post(URL).expect(400);
});

test('PUT replaces a record and needs every field', async () => {
  const { id } = await add();
  const next = { title: 'Refund', amount: 90, category: 'Other', date: '2026-02-01', type: 'Income' };
  const res = await request(app).put(`${URL}/${id}`).send(next).expect(200);
  assert.equal(res.body.title, 'Refund');
  assert.equal(res.body.type, 'Income');
  await request(app).put(`${URL}/${id}`).send({ title: 'Only title' }).expect(400);
  await request(app).put(`${URL}/${MISSING}`).send(next).expect(404);
});

test('PATCH changes only the fields sent', async () => {
  const { id } = await add();
  const res = await request(app).patch(`${URL}/${id}`).send({ amount: 10 }).expect(200);
  assert.equal(res.body.amount, 10);
  assert.equal(res.body.title, valid.title);
  await request(app).patch(`${URL}/${id}`).send({}).expect(400);
  await request(app).patch(`${URL}/${id}`).send({ title: '' }).expect(400);
  await request(app).patch(`${URL}/${MISSING}`).send({ amount: 10 }).expect(404);
});

test('DELETE removes a record once, then returns 404', async () => {
  const { id } = await add();
  await request(app).delete(`${URL}/${id}`).expect(200);
  await request(app).delete(`${URL}/${id}`).expect(404);
  await request(app).get(`${URL}/${id}`).expect(404);
});

test('Query operators and patterns are treated as plain data', async () => {
  await add({ title: 'a.*b (50%) $x' });
  await request(app).post(URL).send({ ...valid, title: { $gt: '' } }).expect(400);
  await request(app).patch(`${URL}/${MISSING}`).send({ $set: { title: 'x' } }).expect(404);
  const search = async (q) => (await request(app).get(URL).query({ search: q }).expect(200)).body.length;
  assert.equal(await search('.*b (50%) $'), 1);
  assert.equal(await search('a...'), 0);
  assert.equal(await search('('), 1);
});

test('Extra fields are dropped, and an id cannot be changed', async () => {
  const { id } = await add({ hacked: true });
  assert.equal((await expenses.findOne({})).hacked, undefined);
  const res = await request(app).patch(`${URL}/${id}`).send({ id: MISSING, _id: MISSING, amount: 3 }).expect(200);
  assert.equal(res.body.id, id);
});

test('The database itself refuses invalid documents', async () => {
  const now = new Date();
  await assert.rejects(expenses.insertOne({ ...valid, amount: -5, createdAt: now, updatedAt: now }));
  await assert.rejects(expenses.insertOne({ title: 'only a title' }));
});

test('CORS allows listed origins only', async () => {
  const ok = await request(app).get('/').set('Origin', 'https://hisaab.example');
  assert.equal(ok.headers['access-control-allow-origin'], 'https://hisaab.example');
  const no = await request(app).get('/').set('Origin', 'https://evil.example');
  assert.equal(no.headers['access-control-allow-origin'], undefined);
});

test('Too many requests from one address return 429', async () => {
  const { createRateLimiter } = await import('../src/middleware/rateLimiter.js');
  const { default: express } = await import('express');
  const small = express().use(createRateLimiter({ limit: 2 })).get('/', (req, res) => res.json({}));
  await request(small).get('/').expect(200);
  await request(small).get('/').expect(200);
  assert.match((await request(small).get('/').expect(429)).body.message, /Too many requests/);
});

test('Unknown routes and malformed URLs return JSON errors', async () => {
  assert.match((await request(app).get('/api/nope').expect(404)).body.message, /Route not found/);
  assert.ok((await request(app).get(`${URL}/%E0%A4%A`).expect(400)).body.message);
});

test('A database failure returns 500 without leaking details, then recovers', async () => {
  const { find } = Object.getPrototypeOf(expenses);
  expenses.find = () => {
    throw new Error('secret-host.mongodb.net refused the connection');
  };
  try {
    const res = await request(app).get(URL).expect(500);
    assert.doesNotMatch(res.text, /secret-host/);
  } finally {
    delete expenses.find;
  }
  assert.equal(expenses.find, find);
  await request(app).get(URL).expect(200);
});
