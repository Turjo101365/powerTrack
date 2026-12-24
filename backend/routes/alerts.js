// The alerts shown on the dashboard
const express = require('express');
const { relayAuthorization } = require('../middleware/relayAuthorization');
const { listAlerts, resolveAlert } = require('../lib/alerts');

const router = express.Router();

// GET /api/alerts?status=open&limit=100
router.get('/api/alerts', async (req, res) => {
  try {
    const limit = req.query.limit == null ? 100 : Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1) return res.status(400).json({ error: 'limit must be a positive integer' });
    return res.json(await listAlerts({ open: req.query.status === 'open', limit: Math.min(limit, 500) }));
  } catch (err) {
    console.error('GET /api/alerts error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.post('/api/alerts/:id/resolve', relayAuthorization, async (req, res) => {
  try {
    if (!(await resolveAlert(req.params.id))) return res.status(404).json({ error: 'No open alert with this id' });
    return res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/alerts/:id/resolve error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
