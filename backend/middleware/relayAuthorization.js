const { RELAY_API_KEY } = require('../config');
const { loginEnabled, hasSession } = require('../lib/session');

// Only the signed-in owner, or a request with the relay key, may switch the power and change settings.
// Without a password and a key everything is open, but only outside production.
function relayAuthorization(req, res, next) {
  if (!RELAY_API_KEY && !loginEnabled()) {
    if (process.env.NODE_ENV === 'production') return res.status(503).json({ error: 'Relay control is not configured' });
    return next();
  }
  if (hasSession(req)) return next();

  const bearerToken = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  const providedKey = req.get('x-relay-api-key') || bearerToken;
  if (!RELAY_API_KEY || providedKey !== RELAY_API_KEY) {
    return res.status(401).json({ error: 'Sign in first' });
  }
  next();
}

module.exports = { relayAuthorization };
