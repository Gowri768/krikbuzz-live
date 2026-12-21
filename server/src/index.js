import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { nextBall, ballsSince } from './simulator.js';
import { MongoClient } from 'mongodb';
import { restore } from './simulator.js';
import { authRoutes } from './auth.js';
import { fileURLToPath } from 'url';
import { predictionRoutes } from './predictions.js';
let col,db;
if (process.env.MONGODB_URI) {
  const client = await new MongoClient(process.env.MONGODB_URI).connect();
  col = client.db().collection('balls');
  db = client.db();
  const old = await col.find({}, { projection: { _id: 0 } })
    .sort({ seq: -1 }).limit(2000).toArray();
  restore(old.reverse());
  console.log('MongoDB connected');
}
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(fileURLToPath(new URL('../../client/dist', import.meta.url))));
if (db) await authRoutes(app, db);
let settle;
if (db) settle = await predictionRoutes(app, db);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/matches', (req, res) =>
  res.json({ matches: [{ id: 'demo', status: 'live' }] }));
app.get('/api/matches/:id/balls', (req, res) => {
  if (req.params.id !== 'demo') return res.status(404).json({ error: 'Match not found' });
  res.json({ balls: ballsSince(Number(req.query.since) || 0) });
});

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (socket, req) => {
  const params = new URL(req.url, 'http://localhost').searchParams;
  if (params.get('matchId') !== 'demo') return socket.close(1008, 'Unknown match');
  socket.matchId = 'demo';
  // Missed balls go first. Node runs this without interruption,
  // so no live ball can slip in between.
  for (const b of ballsSince(Number(params.get('since')) || 0)) {
    socket.send(JSON.stringify(b));
  }
});

setInterval(() => {
  const ball = nextBall();
col?.insertOne({ ...ball }).catch(console.error);
settle?.(ball)?.catch(console.error);
const msg = JSON.stringify(ball);
  for (const client of wss.clients) {
    if (client.matchId === 'demo' && client.readyState === 1) client.send(msg);
  }
}, 2500);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server on ${PORT}`));
