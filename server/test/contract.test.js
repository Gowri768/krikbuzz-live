import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = 'https://krikbuzz-live-8qkp.onrender.com';
const email = `test${Date.now()}@example.com`;
let token;

const call = (path, method = 'GET', body, auth) => fetch(BASE + path, {
  method,
  headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: `Bearer ${auth}` }) },
  body: body && JSON.stringify(body)
});

test('signup returns token and a fan user', async () => {
  const r = await call('/api/auth/signup', 'POST', { name: 'Tester', email, password: 'test1234' });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.ok(d.token);
  assert.equal(d.user.role, 'fan');
  token = d.token;
});

test('duplicate signup is rejected with 409', async () => {
  const r = await call('/api/auth/signup', 'POST', { name: 'Tester', email, password: 'test1234' });
  assert.equal(r.status, 409);
});

test('login works and wrong password gives 401', async () => {
  const ok = await call('/api/auth/login', 'POST', { email, password: 'test1234' });
  assert.ok((await ok.json()).token);
  const bad = await call('/api/auth/login', 'POST', { email, password: 'wrong-pass' });
  assert.equal(bad.status, 401);
});

test('predictions need login and a valid bucket', async () => {
  const noAuth = await call('/api/matches/demo/predictions', 'POST', { bucket: '0-5' });
  assert.equal(noAuth.status, 401);
  const bad = await call('/api/matches/demo/predictions', 'POST', { bucket: '99' }, token);
  assert.equal(bad.status, 400);
});

test('simulate is admin only', async () => {
  assert.equal((await call('/api/matches/demo/simulate', 'POST')).status, 401);
  assert.equal((await call('/api/matches/demo/simulate', 'POST', {}, token)).status, 403);
});

test('chat rate limit: 6th message in 10 seconds gets 429', async () => {
  const codes = [];
  for (let i = 0; i < 6; i++) {
    codes.push((await call('/api/matches/demo/chat', 'POST', { text: '' }, token)).status);
  }
  assert.equal(codes[5], 429); // empty messages are rejected with 400 before any AI call
});