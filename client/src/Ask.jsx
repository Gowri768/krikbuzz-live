import { useState } from 'react';

const URL_ASK = 'https://krikbuzz-live-8qkp.onrender.com/api/matches/demo/ask';
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function Ask() {
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState('');
  const [listening, setListening] = useState(false);

  const ask = async (text = q, speak = false) => {
    if (!text) return;
    setAnswer('Thinking...');
    try {
      const r = await fetch(URL_ASK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text })
      });
      if (!r.ok) {
        const t = await r.text();
        setAnswer(`Error ${r.status}: ${t.slice(0, 120)}`);
        return;
      }
      const d = await r.json();
      setAnswer(d.answer);
      if (speak && 'speechSynthesis' in window) {
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(d.answer));
      }
    } catch {
      setAnswer('Network error, try again');
    }
  };

  const listen = () => {
    const rec = new Recognition();
    rec.lang = 'en-IN';
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => { setListening(false); setAnswer('Could not hear you, try again'); };
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setQ(text);
      ask(text, true);
    };
    rec.start();
  };

  return (
    <section>
      <h3>Ask the match</h3>
      <input value={q} onChange={e => setQ(e.target.value)} aria-label="Question"
        placeholder="Who is the top scorer?" onKeyDown={e => e.key === 'Enter' && ask()} />
      <button onClick={() => ask()}>Ask</button>
      {Recognition && (
        <button onClick={listen} aria-label="Ask by voice">
          {listening ? 'Listening...' : '🎤 Speak'}
        </button>
      )}
      <p role="status">{answer}</p>
    </section>
  );
}