// Registered devices and the relay
const express = require('express');
const fs = require('fs');
const { pool, DATA_FILES } = require('../config');
const { listDevices } = require('../lib/devices');
const { getRelay, setRelay } = require('../lib/relays');
const { setLimit } = require('../lib/limits');
const { finiteNumber } = require('../lib/numbers');
const { relayAuthorization } = require('../middleware/relayAuthorization');

const router = express.Router();
const isDeviceId = value => typeof value === 'string' && value.trim() !== '' && value.length <= 50;

// Phase 7: Device registration used by the dashboard and Wokwi sensor nodes
router.get('/api/devices', async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit || '100', 10) || 100, 1), 500);
    return res.json(await listDevices(limit));
  } catch (err) {
    console.error('GET /api/devices error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.post('/api/devices', async (req, res) => {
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

// PUT /api/devices/:device_id/limit { max_watts }: a load above this raises an alert; null removes the limit
router.put('/api/devices/:device_id/limit', relayAuthorization, async (req, res) => {
  try {
    const { device_id } = req.params;
    const max_watts = req.body?.max_watts === null ? null : finiteNumber(req.body?.max_watts);
    if (!isDeviceId(device_id) || (req.body?.max_watts !== null && !(max_watts > 0))) {
      return res.status(400).json({ error: 'max_watts must be a positive number, or null to remove the limit' });
    }
    await setLimit(device_id, max_watts);
    return res.json({ ok: true, device_id, max_watts });
  } catch (err) {
    console.error('PUT /api/devices/:device_id/limit error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// GET /api/devices/relay?device_id=... The ESP32 asks for its command here
router.get('/api/devices/relay', async (req, res) => {
  try {
    const { device_id } = req.query;
    if (device_id != null && !isDeviceId(device_id)) return res.status(400).json({ error: 'device_id must be 50 characters or fewer' });
    return res.json(await getRelay(device_id));
  } catch (err) {
    console.error('GET /api/devices/relay error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// The dashboard or an automation changes the relay of one device
router.post('/api/devices/relay', relayAuthorization, async (req, res) => {
  try {
    const { device_id, relay_state, control_mode, triggered_by } = req.body || {};
    if (device_id != null && !isDeviceId(device_id)) return res.status(400).json({ error: 'device_id must be 50 characters or fewer' });
    const relay = relay_state == null ? null : String(relay_state).toUpperCase();
    const mode = control_mode == null ? null : String(control_mode).toUpperCase();
    if ((relay == null && mode == null) || (relay != null && !['ON', 'OFF'].includes(relay)) || (mode != null && !['AUTO', 'MANUAL'].includes(mode))) {
      return res.status(400).json({ error: 'Send relay_state (ON or OFF), control_mode (AUTO or MANUAL), or both' });
    }
    const last_action_by = typeof triggered_by === 'string' && triggered_by.trim() ? triggered_by.trim().slice(0, 50) : 'user';
    return res.json({ ok: true, state: await setRelay(device_id ?? undefined, { relay_state: relay, control_mode: mode, last_action_by }) });
  } catch (err) {
    console.error('POST /api/devices/relay error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
