import jwt from 'jsonwebtoken';
import { balls, state } from './simulator.js';

const B = ['0-5', '6-10', '11+'];

export async function predictionRoutes(app, db) {
  const col = db.collection('predictions');
  await col.createIndex({ userId: 1, loop: 1, innings: 1, over: 1 }, { unique: true });

  app.post('/api/matches/:id/predictions', async (req, res) => {
    if (req.params.id !== 'demo') return res.status(404).json({ error: 'Match not found' });
    let user;
    try { user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET); }
    catch { return res.status(401).json({ error: 'Login required' }); }

    const { innings, over, bucket } = req.body ?? {};
    const s = state();
    let next = Math.floor(s.legal / 6);
    const last = balls.at(-1);
    if (last?.loop === s.loop && last.innings === s.innings && last.over === next) next++;

    if (!B.includes(bucket)) return res.status(400).json({ error: 'Invalid bucket' });
    if (innings !== s.innings || over !== next || over > 19)
      return res.status(409).json({ error: 'Over is locked or not open', next: { innings: s.innings, over: next } });
    try {
      await col.insertOne({ userId: user.id, name: user.name, loop: s.loop, innings, over, bucket, points: 0 });
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ error: 'Already predicted' });
      throw e;
    }
    res.status(201).json({ ok: true });
  });

  app.get('/api/matches/:id/leaderboard', async (req, res) => {
    const leaderboard = await col.aggregate([
      { $group: { _id: '$userId', name: { $first: '$name' }, points: { $sum: '$points' } } },
      { $sort: { points: -1 } }, { $limit: 20 }
    ]).toArray();
    res.json({ leaderboard });
  });

  // runs after every ball; scores the over once it ends
  return async (ball) => {
    const s = state();
    const done = s.loop !== ball.loop || s.innings !== ball.innings || (!ball.extra && s.legal % 6 === 0);
    if (!done) return;
    const key = { loop: ball.loop, innings: ball.innings, over: ball.over };
    const runs = balls.filter(b => b.loop === key.loop && b.innings === key.innings && b.over === key.over)
      .reduce((sum, b) => sum + b.totalRuns, 0);
    const i = runs <= 5 ? 0 : runs <= 10 ? 1 : 2;
    for (const [j, bucket] of B.entries()) {
      const points = j === i ? 10 : Math.abs(j - i) === 1 ? 3 : 0;
      await col.updateMany({ ...key, bucket }, { $set: { points } });
    }
  };
}