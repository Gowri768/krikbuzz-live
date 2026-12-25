import * as wp from 'web-push';
const webpush = wp.default ?? wp;

export function pushRoutes(app, db) {
  const subs = db.collection('push_subscriptions');
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  const ready = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
  if (ready) webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:admin@krikbuzz.test', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

  app.get('/api/push/key', (req, res) => res.json({ key: ready ? VAPID_PUBLIC_KEY : null }));

  app.post('/api/push/subscribe', async (req, res) => {
    const sub = req.body;
    if (!sub?.endpoint || !sub?.keys) return res.status(400).json({ error: 'Invalid subscription' });
    await subs.updateOne({ endpoint: sub.endpoint }, { $set: sub }, { upsert: true });
    res.status(201).json({ ok: true });
  });

  let lastSent = 0; // demo wickets fall every minute or so, so send at most one alert per 10 minutes
  return async function notifyWicket(ball) {
    if (!ready || Date.now() - lastSent < 600000) return;
    lastSent = Date.now();
    const payload = JSON.stringify({
      title: 'WICKET!',
      body: `${ball.batter} is out. ${ball.score.runs}/${ball.score.wickets} (${ball.score.overs})`
    });
    for (const s of await subs.find().toArray()) {
      webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload).catch(async (e) => {
        if (e.statusCode === 404 || e.statusCode === 410) await subs.deleteOne({ endpoint: s.endpoint });
        else console.error('Push failed:', e.statusCode);
      });
    }
  };
}