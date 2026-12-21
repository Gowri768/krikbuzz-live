import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export async function authRoutes(app, db) {
  const users = db.collection('users');
  await users.createIndex({ email: 1 }, { unique: true });

  const reply = (res, u) => {
    const user = { id: String(u._id), email: u.email, name: u.name, role: u.role };
    res.json({ token: jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' }), user });
  };

  app.post('/api/auth/signup', async (req, res) => {
    const { email, password, name } = req.body ?? {};
    if (![email, password, name].every(v => typeof v === 'string' && v) || password.length < 6)
      return res.status(400).json({ error: 'Name, email, password (6+) required' });
    const u = { email: email.toLowerCase(), name, hash: await bcrypt.hash(password, 10),
      role: email.toLowerCase() === process.env.ADMIN_EMAIL ? 'admin' : 'fan' };
    try { await users.insertOne(u); }
    catch (e) {
      if (e.code === 11000) return res.status(409).json({ error: 'Email already used' });
      throw e;
    }
    reply(res, u);
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body ?? {};
    const u = await users.findOne({ email: String(email).toLowerCase() });
    if (!u || !(await bcrypt.compare(String(password), u.hash)))
      return res.status(401).json({ error: 'Wrong email or password' });
    reply(res, u);
  });
}