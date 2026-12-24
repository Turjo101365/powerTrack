// Signing in and out on the dashboard
const express = require('express');
const { loginEnabled, isPassword, startSession, endSession, hasSession } = require('../lib/session');

const router = express.Router();

// Ten wrong passwords in 15 minutes, then this address has to wait
const WINDOW_MS = 15 * 60_000;
const failures = new Map();
setInterval(() => {
  for (const [ip, entry] of failures) if (Date.now() - entry.since > WINDOW_MS) failures.delete(ip);
}, WINDOW_MS).unref();

router.get('/api/auth/me', (req, res) => res.json({ enabled: loginEnabled(), signed_in: hasSession(req) }));

router.post('/api/auth/login', (req, res) => {
  if (!loginEnabled()) return res.status(503).json({ error: 'Set ADMIN_PASSWORD on the server to use the login' });
  let entry = failures.get(req.ip);
  if (!entry || Date.now() - entry.since > WINDOW_MS) entry = { count: 0, since: Date.now() };
  if (entry.count >= 10) return res.status(429).json({ error: 'Too many wrong passwords. Try again in 15 minutes.' });
  if (typeof req.body?.password !== 'string' || !isPassword(req.body.password)) {
    failures.set(req.ip, { ...entry, count: entry.count + 1 });
    return res.status(401).json({ error: 'Wrong password' });
  }
  failures.delete(req.ip);
  startSession(res);
  return res.json({ ok: true });
});

router.post('/api/auth/logout', (req, res) => {
  endSession(res);
  return res.json({ ok: true });
});

module.exports = router;
