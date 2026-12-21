import test from 'node:test';
import assert from 'node:assert/strict';
import { nextBall, ballsSince } from '../src/simulator.js';

const BASE = 'https://krikbuzz-live-8qkp.onrender.com';

test('seq increases and missed balls replay', () => {
  const a = nextBall(), b = nextBall();
  assert.equal(b.seq, a.seq + 1);
  assert.deepEqual(ballsSince(a.seq).map(x => x.seq), [b.seq]);
});

test('over has only 6 legal balls', () => {
  for (let i = 0; i < 100; i++) {
    const x = nextBall();
    assert.ok(x.ball >= 1 && x.ball <= 6);
  }
});

test('health API contract', async () => {
  const r = await fetch(`${BASE}/api/health`);
  assert.deepEqual(await r.json(), { status: 'ok' });
});