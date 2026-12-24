// Simple in-memory rate limiter (per-IP, minute window)
const rateMap = new Map();
function rateLimiter(req, res, next){
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const entry = rateMap.get(ip) || { count: 0, ts: now };
  if (now - entry.ts > 60_000) { entry.count = 0; entry.ts = now; }
  entry.count++;
  rateMap.set(ip, entry);
  if (entry.count > 300) return res.status(429).json({ error: 'rate limit exceeded' });
  next();
}

// Forget visitors whose minute is over, so the list does not grow for as long as the server runs
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateMap) if (now - entry.ts > 60_000) rateMap.delete(ip);
}, 60_000).unref();

module.exports = { rateLimiter };
