import { balls } from './simulator.js';

let latest = null;
export const latestSummary = () => latest;

function stats(loop, innings) {
  const list = balls.filter(b => b.loop === loop && b.innings === innings);
  const players = {};
  let fours = 0, sixes = 0, wickets = 0;
  for (const b of list) {
    const p = players[b.batter] ??= { runs: 0 };
    p.runs += b.batRuns;
    if (b.batRuns === 4) fours++;
    if (b.batRuns === 6) sixes++;
    if (b.wicket) wickets++;
  }
  const top = Object.entries(players).sort((a, b) => b[1].runs - a[1].runs)[0];
  return { innings, score: list.at(-1).score, fours, sixes, wickets, topScorer: top[0], topRuns: top[1].runs };
}

export async function summarize(ball, broadcast) {
  const s = stats(ball.loop, ball.innings);
  let highlights = [
    `${s.score.runs}/${s.score.wickets} in ${s.score.overs} overs`,
    `${s.topScorer} top-scored with ${s.topRuns}`,
    `${s.fours} fours and ${s.sixes} sixes`
  ];
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b', reasoning_effort: 'low', temperature: 0,
        messages: [
          { role: 'system', content: 'Write exactly 3 short cricket highlight lines, one per line, no numbering, using only this innings data. Never invent numbers.' },
          { role: 'user', content: JSON.stringify(s) }
        ]
      })
    });
    if (r.ok) {
      const lines = (await r.json()).choices[0].message.content.split('\n').map(l => l.trim()).filter(Boolean);
      const allowed = new Set(JSON.stringify(s).match(/\d+(\.\d+)?/g));
      const clean = lines.length === 3 && lines.every(l => (l.match(/\d+(\.\d+)?/g) ?? []).every(n => allowed.has(n)));
      if (clean) highlights = lines; // otherwise keep the plain facts above
    } else console.log('Summary failed:', r.status);
  } catch (e) { console.error(e.message); }

  latest = { type: 'summary', matchId: 'demo', innings: s.innings, loop: ball.loop, highlights };
  broadcast(latest);
}