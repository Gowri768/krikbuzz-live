import { useEffect, useState } from 'react';

const API = 'https://krikbuzz-live-8qkp.onrender.com/api';

export default function Panel() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [msg, setMsg] = useState('');
  const [board, setBoard] = useState([]);

  useEffect(() => {
    const load = () => fetch(`${API}/matches/demo/leaderboard`)
      .then(r => r.json()).then(d => setBoard(d.leaderboard)).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const post = async (path, body) => {
    const r = await fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    });
    return r.json();
  };

  const auth = async (type) => {
    const d = await post(`/auth/${type}`, form);
    if (!d.token) return setMsg(d.error);
    localStorage.setItem('token', d.token);
    setToken(d.token);
    setMsg('');
  };

  const predict = async (bucket) => {
    const path = '/matches/demo/predictions';
    let d = await post(path, { bucket });
    if (d.next) d = await post(path, { ...d.next, bucket });
    setMsg(d.ok ? `Saved: ${bucket}` : d.error);
  };

  return (
    <section>
      {token ? (
        <>
          <h3>Next over runs?</h3>
          {['0-5', '6-10', '11+'].map(b => <button key={b} onClick={() => predict(b)}>{b}</button>)}
          <button onClick={() => { localStorage.removeItem('token'); setToken(null); }}>Logout</button>
        </>
      ) : (
        <>
          {Object.keys(form).map(k => (
            <input key={k} placeholder={k} aria-label={k} type={k === 'password' ? 'password' : 'text'}
              value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} />
          ))}
          <button onClick={() => auth('signup')}>Sign up</button>
          <button onClick={() => auth('login')}>Login</button>
        </>
      )}
      <p>{msg}</p>
      <h3>Leaderboard</h3>
      <ol>{board.map(u => <li key={u._id}>{u.name}: {u.points}</li>)}</ol>
    </section>
  );
}