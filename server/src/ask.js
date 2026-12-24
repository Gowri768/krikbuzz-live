import { balls, state } from './simulator.js';

function facts() {
  const innings = {};
  for (const b of balls.filter(b => b.loop === state().loop && b.batter)) {
    const i = innings[b.innings] ??= { score: null, batters: {} };
    i.score = b.score;
    const p = i.batters[b.batter] ??= { runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
    p.runs += b.batRuns;
    if (b.extra !== 'wide') p.balls++;
    if (b.batRuns === 4) p.fours++;
    if (b.batRuns === 6) p.sixes++;
    if (b.wicket) p.out = true;
  }
  return innings;
}

// Answers simple questions straight from stored stats, used when the AI is unavailable
function quick(q) {
  const f = facts();
  const n = Object.keys(f).at(-1);
  if (!n) return null;
  const { score, batters } = f[n];
  const list = Object.entries(batters);
  q = q.toLowerCase();
  if (/\bout\b|dismissed/.test(q)) {
    const o = list.filter(([, p]) => p.out).map(([name]) => name);
    return o.length ? `Out so far in innings ${n}: ${o.join(', ')}.` : 'Nobody is out yet.';
  }
  if (/top|most runs|highest|best/.test(q) && list.length) {
    const [name, p] = list.sort((a, b) => b[1].runs - a[1].runs)[0];
    return `${name} is the top scorer in innings ${n} with ${p.runs} runs.`;
  }
  if (/score/.test(q)) return `Innings ${n}: ${score.runs}/${score.wickets} in ${score.overs} overs.`;
  if (/wicket/.test(q)) return `${score.wickets} wickets are down in innings ${n}.`;
  if (/six/.test(q)) return `${list.reduce((s, [, p]) => s + p.sixes, 0)} sixes in innings ${n}.`;
  return null;
}

export function askRoute(app) {
  app.post('/api/matches/:id/ask', async (req, res) => {
    const question = String(req.body?.question ?? '').slice(0, 200);
    if (!question) return res.status(400).json({ error: 'Question required' });

    const fallback = () => {
      const a = quick(question);
      return a ? res.json({ answer: a }) : res.status(503).json({ error: 'AI is busy, try again in a minute' });
    };

    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: JSON.stringify({
          model: 'openai/gpt-oss-20b', reasoning_effort: 'low', temperature: 0,
          messages: [
            { role: 'system', content: `Answer in one sentence using only this match data: ${JSON.stringify(facts())}. Never invent numbers. If the data cannot answer, say "I can't answer that from the match data."` },
            { role: 'user', content: question }
          ]
        })
      });
      if (!r.ok) {
        console.log('Ask failed:', r.status, await r.text());
        return fallback();
      }
      const d = await r.json();
      res.json({ answer: d.choices[0].message.content });
    } catch (e) {
      console.error('Ask crashed:', e.message);
      fallback();
    }
  });
}