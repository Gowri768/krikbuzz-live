import { useEffect, useRef, useState } from 'react';
import Panel from './Panel.jsx';
import Chat from './Chat.jsx';
import Ask from './Ask.jsx';
import Notify from './Notify.jsx';

const WS = `${location.protocol === 'https:' ? 'wss' : 'ws'}://krikbuzz-live-8qkp.onrender.com/ws?matchId=demo`;

const saved = () => {
  try { return JSON.parse(localStorage.getItem('balls')) ?? []; } catch { return []; }
};

export default function App() {
  const [balls, setBalls] = useState(saved);
  const [lines, setLines] = useState({});
  const [summary, setSummary] = useState(null);
  const [online, setOnline] = useState(navigator.onLine);
  const last = useRef(balls[0]?.seq ?? 0);
  useEffect(() => {
  fetch('https://krikbuzz-live-8qkp.onrender.com/api/matches/demo/summary')
    .then(r => r.json())
    .then(d => d.summary && setSummary(d.summary))
    .catch(() => {});
}, []);
  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);

  useEffect(() => {
    try { localStorage.setItem('balls', JSON.stringify(balls)); } catch { /* storage full or blocked */ }
  }, [balls]);

  useEffect(() => {
    let ws, timer, stop = false;
    const connect = () => {
      ws = new WebSocket(`${WS}&since=${last.current}`);
      ws.onmessage = (e) => {
        const b = JSON.parse(e.data);
        if (b.type === 'summary') { setSummary(b); return; }
        if (b.type === 'commentary') {
          setLines(l => ({ ...l, [b.seq]: b.text }));
          return;
        }
        if (b.type !== 'ball') {
          window.dispatchEvent(new CustomEvent('chat', { detail: b }));
          return;
        }
        if (b.seq <= last.current) return;
        last.current = b.seq;
        setBalls(list => [b, ...list].slice(0, 12));
      };
      ws.onclose = () => { if (!stop) timer = setTimeout(connect, 1000); };
    };
    connect();
    return () => { stop = true; clearTimeout(timer); ws.close(); };
  }, []);

  const s = balls[0]?.score;
  if (!s) return <p>Connecting...</p>;

  return (
    <main>
      <h1>Krikbuzz Live</h1>
      {!online && <p role="status">Offline: showing the last score</p>}
      <h2>{s.runs}/{s.wickets} ({s.overs})</h2>
      <p>Run rate: {s.runRate} {s.target && `| Target: ${s.target}`}</p>
      {summary && (
  <section>
    <h3>Innings {summary.innings} summary</h3>
    <ul>{summary.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
  </section>
)}
      <Panel />
      <Notify />
      <Chat />
      <Ask />
      <ul>
        {balls.map(b => (
          <li key={b.seq}>
            {b.over}.{b.ball}: {b.wicket ? 'WICKET' : `${b.totalRuns} run(s)`} {b.extra}
            <div>{lines[b.seq] ?? b.commentary}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}