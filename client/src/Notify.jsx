import { useState } from 'react';

const API = 'https://krikbuzz-live-8qkp.onrender.com/api';

const toKey = (b64) => {
  const raw = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export default function Notify() {
  const [msg, setMsg] = useState('');
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    if (!supported) return <section><p role="status">Wicket alerts need Chrome or Edge (not an in-app browser).</p></section>;

  const enable = async () => {
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setMsg('Notifications are blocked in this browser');
      const { key } = await (await fetch(`${API}/push/key`)).json();
      if (!key) return setMsg('Alerts are not set up on the server');
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(key) });
      const r = await fetch(`${API}/push/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub)
      });
      setMsg(r.ok ? 'Wicket alerts are on' : 'Could not save the subscription');
    } catch {
      setMsg('Could not enable alerts');
    }
  };

  return (
    <section>
      <button onClick={enable}>🔔 Wicket alerts</button>
      <p role="status">{msg}</p>
    </section>
  );
}