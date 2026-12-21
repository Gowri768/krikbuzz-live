let queue = [];

export function comment(ball, viewers, broadcast) {
  if (!viewers) { queue = []; return; }
  queue.push(ball);
  if (queue.length >= 4) generate(queue.splice(0), broadcast).catch(console.error);
}

async function generate(batch, broadcast) {
  const data = batch.map(({ batter, batRuns, extra, wicket }) => ({ batter, batRuns, extra, wicket }));
  let lines = [];
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(6000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b', reasoning_effort: 'low',
        messages: [
          { role: 'system', content: 'For each ball, write one short cricket commentary line using only its data. One line per ball, same order, no numbering.' },
          { role: 'user', content: JSON.stringify(data) }
        ]
      })
    });
    if (r.ok) lines = (await r.json()).choices[0].message.content.split('\n').filter(l => l.trim());
    else console.log('Commentary failed:', r.status, await r.text());
  } catch (e) { console.error(e.message); }

  batch.forEach((b, i) => broadcast({
    type: 'commentary', matchId: b.matchId, seq: b.seq,
    text: (lines.length === batch.length && lines[i]) ||
      `${b.batter}: ${b.wicket ? 'OUT!' : `${b.batRuns} run(s)`} ${b.extra ?? ''}`
  }));
}