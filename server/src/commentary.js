const cache = new Map();
let queue = [], busy = false, waitUntil = 0;

const keyOf = ({ batter, batRuns, extra, wicket }) => JSON.stringify({ batter, batRuns, extra, wicket });

export function comment(ball, viewers, broadcast) {
  const plain = `${ball.batter}: ${ball.wicket ? 'OUT!' : `${ball.batRuns} run(s)`} ${ball.extra ?? ''}`;
  const key = keyOf(ball);
  ball.commentary = cache.get(key) ?? plain; // replayed balls carry this
  if (!viewers) return;
  broadcast({ type: 'commentary', matchId: ball.matchId, seq: ball.seq, text: ball.commentary });
  if (cache.has(key)) return;
  if (!queue.includes(key)) queue.push(key);
  if (queue.length >= 5 && !busy && Date.now() > waitUntil) generate(queue.splice(0, 5));
}

async function generate(keys) {
  busy = true;
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(6000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b', reasoning_effort: 'low',
        messages: [
          { role: 'system', content: 'For each ball, write one short cricket commentary line using only its data. One line per ball, same order, no numbering.' },
          { role: 'user', content: `[${keys.join(',')}]` }
        ]
      })
    });
    if (!r.ok) { waitUntil = Date.now() + 60000; console.log('Commentary failed:', r.status); return; }
    const lines = (await r.json()).choices[0].message.content.split('\n').filter(l => l.trim());
    if (lines.length === keys.length) keys.forEach((k, i) => cache.set(k, lines[i]));
  } catch (e) { console.error(e.message); }
  finally { busy = false; }
}