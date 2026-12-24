import jwt from 'jsonwebtoken';

const BAD = /\b(idiot|stupid|fuck|shit|bastard|bitch|asshole|kill you|loser)\b/i;
const localCheck = (t) => BAD.test(t);

async function isAbusive(text) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b', reasoning_effort: 'low', temperature: 0,
      messages: [
        { role: 'system', content: 'You moderate cricket fan chat. Normal cheering, praise and criticism of play are fine. Reply with one word: BLOCK only for insults, slurs, hate or threats, otherwise ALLOW.' },
        { role: 'user', content: text }
      ]
    })
  });
  if (!r.ok) throw new Error(`Groq ${r.status}`);
  const d = await r.json();
  const out = d.choices[0].message.content.trim().toUpperCase();
  console.log('Moderation:', out);
  return out.startsWith('BLOCK');
}

export function chatRoutes(app, db, broadcast) {
  const hits = new Map();
  app.post('/api/matches/:id/chat', async (req, res) => {
    let user;
    try { user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET); }
    catch { return res.status(401).json({ error: 'Login required' }); }

    const now = Date.now();
    const recent = (hits.get(user.id) ?? []).filter(t => now - t < 10000);
    if (recent.length >= 5) return res.status(429).json({ error: 'Slow down' });
    hits.set(user.id, [...recent, now]);

    const text = String(req.body?.text ?? '').trim().slice(0, 200);
    if (!text) return res.status(400).json({ error: 'Empty message' });

    let blocked;
    try { blocked = await isAbusive(text); }
    catch (e) { console.error(e.message); blocked = localCheck(text); }
    if (blocked) return res.status(422).json({ error: 'Message blocked' });

    const msg = { type: 'chat', matchId: req.params.id, name: user.name, text, at: now };
    await db.collection('chat').insertOne({ ...msg });
    broadcast(msg);
    res.status(201).json(msg);
  });
}