import { useEffect, useState } from 'react';

const URL_CHAT = 'https://krikbuzz-live-8qkp.onrender.com/api/matches/demo/chat';

export default function Chat() {
  const [list, setList] = useState([]);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const add = (e) => setList(l => [...l, e.detail].slice(-20));
    window.addEventListener('chat', add);
    return () => window.removeEventListener('chat', add);
  }, []);

  const send = async () => {
    const r = await fetch(URL_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify({ text })
    });
    if (r.ok) { setText(''); setMsg(''); }
    else setMsg((await r.json()).error);
  };

  return (
    <section>
      <h3>Fan chat</h3>
      {list.map((m, i) => <p key={i}><b>{m.name}:</b> {m.text}</p>)}
      <input value={text} onChange={e => setText(e.target.value)} aria-label="Chat message"
        onKeyDown={e => e.key === 'Enter' && send()} placeholder="Say something" />
      <button onClick={send}>Send</button>
      <p role="status">{msg}</p>
    </section>
  );
}