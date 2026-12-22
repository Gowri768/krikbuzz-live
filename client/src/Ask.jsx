import { useState } from 'react';

const URL_ASK = 'https://krikbuzz-live-8qkp.onrender.com/api/matches/demo/ask';

export default function Ask() {
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState('');

  const ask = async () => {
    if (!q) return;
    setAnswer('Thinking...');
    try {
      const r = await fetch(URL_ASK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q })
      });
      if (!r.ok) {
  const t = await r.text();
  setAnswer(`Error ${r.status}: ${t.slice(0, 120)}`);
  return;
}
const d = await r.json();
setAnswer(d.answer);
    } catch {
      setAnswer('Network error, try again');
    }
  };

  return (
    <section>
      <h3>Ask the match</h3>
      <input value={q} onChange={e => setQ(e.target.value)} aria-label="Question"
        placeholder="Who is the top scorer?" onKeyDown={e => e.key === 'Enter' && ask()} />
      <button onClick={ask}>Ask</button>
      <p role="status">{answer}</p>
    </section>
  );
}