const URL = 'wss://krikbuzz-live-8qkp.onrender.com/ws?matchId=demo&since=999999999';
const seen = new Map();

for (let i = 0; i < 50; i++) {
  const ws = new WebSocket(URL);
  ws.onmessage = (e) => {
    const b = JSON.parse(e.data);
    if (b.type !== 'ball') return;
    if (!seen.has(b.seq)) seen.set(b.seq, []);
    seen.get(b.seq).push(Date.now());
  };
}

setTimeout(() => {
  const rows = [...seen.values()].slice(1, -1); // skip partial first and last
  const full = rows.filter(t => t.length === 50).length;
  const spread = Math.max(...rows.map(t => Math.max(...t) - Math.min(...t)));
  console.log(`balls: ${rows.length}, reached all 50: ${full}, max spread: ${spread} ms`);
  process.exit();
}, 30000);