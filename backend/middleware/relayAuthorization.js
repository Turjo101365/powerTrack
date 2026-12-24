const { RELAY_API_KEY } = require('../config');

// Only requests with the relay key may switch the power
function relayAuthorization(req, res, next) {
  if (process.env.NODE_ENV === 'production' && !RELAY_API_KEY) {
    return res.status(503).json({ error: 'Relay control is not configured' });
  }
  if (!RELAY_API_KEY) return next();

  const bearerToken = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  const providedKey = req.get('x-relay-api-key') || bearerToken;
  if (providedKey !== RELAY_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized relay control request' });
  }
  next();
}

module.exports = { relayAuthorization };
