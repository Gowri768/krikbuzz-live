import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { fileURLToPath } from 'url';
import { MongoClient } from 'mongodb';
import jwt from 'jsonwebtoken';
import { nextBall, ballsSince, restore, state} from './simulator.js';
import { authRoutes } from './auth.js';
import { predictionRoutes } from './predictions.js';
import { chatRoutes } from './chat.js';
import { askRoute } from './ask.js';
import { comment } from './commentary.js';
import { summarize, latestSummary } from './summary.js';
import { pushRoutes } from './push.js';
let col, db;
if (process.env.MONGODB_URI) {
  const client = await new MongoClient(process.env.MONGODB_URI).connect();
  db = client.db();
  col = db.collection('balls');
  await col.createIndex({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });
  const old = await col.find({}, { projection: { _id: 0, createdAt: 0 } })
    .sort({ seq: -1 }).limit(2000).toArray();
  restore(old.reverse());
  console.log('MongoDB connected');
}

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(fileURLToPath(new URL('../../client/dist', import.meta.url))));

askRoute(app);
let settle,notify;
if (db) {
  await authRoutes(app, db);
  settle = await predictionRoutes(app, db);
  notify = pushRoutes(app, db);
}

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/matches', (req, res) =>
  res.json({ matches: [{ id: 'demo', status: 'live' }] }));
app.get('/api/matches/:id/balls', (req, res) => {
  if (req.params.id !== 'demo') return res.status(404).json({ error: 'Match not found' });
  res.json({ balls: ballsSince(Number(req.query.since) || 0) });
});

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const broadcast = (m) => wss.clients.forEach(c => {
  if (c.matchId === m.matchId && c.readyState === 1) c.send(JSON.stringify(m));
});
if (db) chatRoutes(app, db, broadcast);

wss.on('connection', (socket, req) => {
  const params = new URL(req.url, 'http://localhost').searchParams;
  if (params.get('matchId') !== 'demo') return socket.close(1008, 'Unknown match');
  socket.matchId = 'demo';
  // Missed balls go first, before any live ball
  for (const b of ballsSince(Number(params.get('since')) || 0)) {
    socket.send(JSON.stringify(b));
  }
});

function tick() {
  const ball = nextBall();
  comment(ball, wss.clients.size, broadcast); // first, so the ball carries its commentary
  col?.insertOne({ ...ball, createdAt: new Date() }).catch(console.error);
  settle?.(ball)?.catch(console.error);
  broadcast(ball);
    const after = state();
  if (after.innings !== ball.innings || after.loop !== ball.loop) summarize(ball, broadcast).catch(console.error);
  if (ball.wicket) notify?.(ball).catch(console.error);
  return ball;
}
setInterval(tick, 2500);
app.get('/api/matches/:id/summary', (req, res) => res.json({ summary: latestSummary() }));
app.post('/api/matches/:id/simulate', (req, res) => {
  let user;
  try { user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET); }
  catch { return res.status(401).json({ error: 'Login required' }); }
  if (user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  if (req.params.id !== 'demo') return res.status(404).json({ error: 'Match not found' });
  res.json({ ball: tick() });
});
process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));
process.on('uncaughtException', (e) => console.error('Uncaught exception:', e));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server on ${PORT}`));