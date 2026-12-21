export async function comment(ball, viewers, broadcast) {
  if (!viewers) return; // saves free API limit
  const { batter, batRuns, extra, wicket } = ball;
  let text = `${batter}: ${wicket ? 'OUT!' : `${batRuns} run(s)`} ${extra ?? ''}`;
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b', reasoning_effort: 'low',
        messages: [
          { role: 'system', content: 'Write one short cricket commentary line using only this ball data. Do not add names, numbers or facts.' },
          { role: 'user', content: JSON.stringify({ batter, batRuns, extra, wicket }) }
        ]
      })
    });
    if (r.ok) text = (await r.json()).choices[0].message.content || text;
  } catch (e) { console.error(e.message); }
  broadcast({ type: 'commentary', matchId: ball.matchId, seq: ball.seq, text });
}