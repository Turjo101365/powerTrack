const express = require('express');
const fs = require('fs');
const { pool, DATA_FILES } = require('./config');
const { rateLimiter } = require('./middleware/rateLimiter');
const { relayAuthorization } = require('./middleware/relayAuthorization');
const { parseJsonLog } = require('./lib/store');
const { ensureSchema } = require('./lib/schema');

const app = express();
// Hosts such as Render put one proxy in front; without this every visitor would share its address
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));

app.use(rateLimiter);

app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: 'PowerTrack Backend API is running on port 3000.',
    frontend_url: 'http://localhost:5174',
    endpoints: [
      '/api/readings/health',
      '/api/readings',
      '/api/readings/latest',
      '/api/devices/relay'
    ]
  });
});

app.use(require('./routes/readings'));
app.use(require('./routes/insights'));
app.use(require('./routes/tools'));

// Phase 7: Device registration used by the dashboard and Wokwi sensor nodes
app.get('/api/devices', async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit || '100', 10), 1), 500);
    if (pool) {
      const { rows } = await pool.query(
        'SELECT device_id, label, relay_pin, is_essential, current_state, registered_at FROM devices ORDER BY registered_at DESC NULLS LAST, id DESC LIMIT $1',
        [limit]
      );
      return res.json(rows);
    }
    return res.json(parseJsonLog(DATA_FILES.devices, limit).reverse());
  } catch (err) {
    console.error('GET /api/devices error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

app.post('/api/devices', async (req, res) => {
  try {
    const { device_id, label, relay_pin, is_essential, current_state } = req.body || {};
    const deviceId = typeof device_id === 'string' ? device_id.trim() : '';
    if (!deviceId || deviceId.length > 50) {
      return res.status(400).json({ error: 'device_id is required and must be 50 characters or fewer' });
    }

    const row = {
      device_id: deviceId,
      label: typeof label === 'string' && label.trim() ? label.trim().slice(0, 100) : null,
      relay_pin: typeof relay_pin === 'string' && relay_pin.trim() ? relay_pin.trim().slice(0, 20) : null,
      is_essential: typeof is_essential === 'boolean' ? is_essential : true,
      current_state: typeof current_state === 'string' && current_state.trim()
        ? current_state.trim().slice(0, 10).toLowerCase()
        : 'on',
      registered_at: new Date().toISOString()
    };

    if (pool) {
      await pool.query(
        `INSERT INTO devices(device_id, label, name, relay_pin, is_essential, current_state, registered_at)
         VALUES($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (device_id) DO UPDATE SET
           label = EXCLUDED.label,
           name = EXCLUDED.name,
           relay_pin = EXCLUDED.relay_pin,
           is_essential = EXCLUDED.is_essential,
           current_state = EXCLUDED.current_state,
           registered_at = EXCLUDED.registered_at`,
        [row.device_id, row.label, row.label || row.device_id, row.relay_pin, row.is_essential, row.current_state, row.registered_at]
      );
      return res.json({ ok: true, stored: 'postgres', device: row });
    }

    fs.appendFileSync(DATA_FILES.devices, JSON.stringify(row) + '\n');
    return res.json({ ok: true, stored: 'file', device: row });
  } catch (err) {
    console.error('POST /api/devices error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// Phase 7: Automation & Smart Relay Command Handling (ESP32 Polling & Manual Override)
let relayControllerState = {
  device_id: 'esp32-main-01',
  relay_state: 'ON',       // 'ON' or 'OFF'
  control_mode: 'AUTO',    // 'AUTO' or 'MANUAL'
  last_action_by: 'system',
  last_updated: new Date().toISOString()
};

// ESP32 queries current relay command state
app.get('/api/devices/relay', (req, res) => {
  return res.json(relayControllerState);
});

// Dashboard or AI automation changes relay state
app.post('/api/devices/relay', relayAuthorization, (req, res) => {
  try {
    const { relay_state, control_mode, triggered_by } = req.body || {};
    const relay = relay_state == null ? null : String(relay_state).toUpperCase();
    const mode = control_mode == null ? null : String(control_mode).toUpperCase();
    if ((relay == null && mode == null) || (relay != null && !['ON', 'OFF'].includes(relay)) || (mode != null && !['AUTO', 'MANUAL'].includes(mode))) {
      return res.status(400).json({ error: 'Send relay_state (ON or OFF), control_mode (AUTO or MANUAL), or both' });
    }
    if (relay) relayControllerState.relay_state = relay;
    if (mode) relayControllerState.control_mode = mode;
    relayControllerState.last_action_by = typeof triggered_by === 'string' && triggered_by.trim() ? triggered_by.trim().slice(0, 50) : 'user';
    relayControllerState.last_updated = new Date().toISOString();
    return res.json({ ok: true, state: relayControllerState });
  } catch (err) {
    console.error('POST /api/devices/relay error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

const port = process.env.PORT || 3000;

async function startServer() {
  // Apply the schema before accepting requests so a newly provisioned database
  // cannot receive telemetry before the tables and range-query index exist.
  if (pool) await ensureSchema();
  app.listen(port, '0.0.0.0', () => {
    console.log(`PowerTrack backend listening on port ${port} (0.0.0.0)`);
  });
}

if (require.main === module) startServer();

module.exports = { app };
