// The API must start working by itself once a database that was down comes back.
import assert from 'node:assert/strict';
import net from 'node:net';
import { after, test } from 'node:test';
import request from 'supertest';

const target = new URL(process.env.TEST_MONGODB_URI);
const PORT = 27555;
process.env.MONGODB_URI = `mongodb://127.0.0.1:${PORT}/?directConnection=true`;
process.env.MONGODB_DB = 'hisaab_recovery_test';

const { default: app } = await import('../src/app.js');
const { closeConnection, getExpenses } = await import('../src/db/connection.js');

// Forwards to the real server, so the "database" can be switched on and off.
const proxy = net.createServer((socket) => {
  const upstream = net.connect(Number(target.port) || 27017, target.hostname);
  socket.pipe(upstream).pipe(socket);
  for (const end of [socket, upstream]) end.on('error', () => end.destroy());
});

after(async () => {
  await (await getExpenses()).drop();
  await closeConnection();
  proxy.close();
});

test('Requests fail with 500 while the database is down, then recover', async () => {
  await request(app).get('/api/expenses').expect(500);
  await request(app).get('/api/health').expect(500);
  await new Promise((resolve) => { proxy.listen(PORT, '127.0.0.1', resolve); });
  assert.deepEqual((await request(app).get('/api/expenses').expect(200)).body, []);
  await request(app).get('/api/health').expect(200);
});
