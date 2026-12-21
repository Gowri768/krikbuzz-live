import { useEffect, useRef, useState } from 'react';
import Panel from './Panel.jsx';
import Chat from './Chat.jsx';
import Ask from './Ask.jsx';
const WS = 'wss://krikbuzz-live-8qkp.onrender.com/ws?matchId=demo';

export default function App() {
  const [balls, setBalls] = useState([]);
  const [lines, setLines] = useState({});
  const last = useRef(0);

  useEffect(() => {
    let ws, timer, stop = false;
    const connect = () => {
      ws = new WebSocket(`${WS}&since=${last.current}`);
      ws.onmessage = (e) => {
        const b = JSON.parse(e.data);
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
      <h2>{s.runs}/{s.wickets} ({s.overs})</h2>
      <p>Run rate: {s.runRate} {s.target && `| Target: ${s.target}`}</p>
      <Panel />
      <Chat />
      <Ask />
      <ul>
        {balls.map(b => (
          <li key={b.seq}>
            {b.over}.{b.ball}: {b.wicket ? 'WICKET' : `${b.totalRuns} run(s)`} {b.extra}
            <div>{lines[b.seq]}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}