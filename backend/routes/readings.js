// Stores readings and gives them back
const express = require('express');
const fs = require('fs');
const { pool, SUPABASE_URL, SUPABASE_KEY, DATA_FILES } = require('../config');
const { parseLogLines } = require('../lib/store');
const { checkLimit } = require('../lib/alerts');
const { finiteNumber } = require('../lib/numbers');

const router = express.Router();
const fetch = global.fetch || require('node-fetch');

// ?device_id=... limits an answer to one device; without it all devices are included
const deviceOf = req => (typeof req.query.device_id === 'string' && req.query.device_id ? req.query.device_id : null);
const readLog = device => parseLogLines(Infinity).filter(r => !device || r.device_id === device);

router.post('/api/readings', async (req, res) => {
  try {
    const { device_id, voltage, current, power_watts } = req.body || {};
    const deviceId = typeof device_id === 'string' ? device_id.trim() : '';
    if (!deviceId || deviceId.length > 50 || voltage == null || current == null || power_watts == null) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const v = finiteNumber(voltage);
    const c = finiteNumber(current);
    const p = finiteNumber(power_watts);
    if (v == null || c == null || p == null || v < 0 || c < 0 || p < 0) {
      return res.status(422).json({ error: 'Voltage, current, and power_watts must be finite non-negative numbers' });
    }

    const row = {
      device_id: deviceId,
      voltage: v,
      current: c,
      power_watts: p,
      recorded_at: new Date().toISOString()
    };

    await checkLimit(row);

    if (pool) {
      try {
        await pool.query(
          'INSERT INTO readings(device_id, voltage, current, power_watts, recorded_at) VALUES($1,$2,$3,$4,$5)',
          [row.device_id, row.voltage, row.current, row.power_watts, row.recorded_at]
        );
        return res.json({ ok: true, stored: 'postgres' });
      } catch (dbErr) {
        console.error('Postgres insert failed, will attempt REST fallback:', dbErr.message || dbErr);
        // fall through to REST fallback
      }
    }

    // REST fallback to Supabase if URL/key provided
    if (SUPABASE_URL && SUPABASE_KEY) {
      try {
        const url = `${SUPABASE_URL.replace(/\/+$/,'')}/rest/v1/readings`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`,
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(row)
        });
        if (!resp.ok) {
          const txt = await resp.text();
          console.error('Supabase REST insert failed:', resp.status, txt);
        } else {
          const data = await resp.json();
          return res.json({ ok: true, stored: 'supabase-rest', result: data });
        }
      } catch (restErr) {
        console.error('Supabase REST insert error:', restErr.message || restErr);
      }
    }

    // Fallback: append to local log for easy testing
    fs.appendFileSync(DATA_FILES.readings, JSON.stringify(row) + '\n');
    return res.json({ ok: true, stored: 'file' });
  } catch (err) {
    console.error('POST /api/readings error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// GET /api/readings?limit=50
router.get('/api/readings', async (req, res) => {
  try {
    const requestedLimit = req.query.limit == null ? 50 : Number(req.query.limit);
    if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
      return res.status(400).json({ error: 'limit must be a positive integer' });
    }
    const limit = Math.min(1000, requestedLimit);
    const device = deviceOf(req);
    if (pool) {
      const { rows } = await pool.query('SELECT * FROM readings WHERE $2::text IS NULL OR device_id = $2 ORDER BY recorded_at DESC LIMIT $1', [limit, device]);
      return res.json(rows);
    }
    const rows = readLog(device).slice(-limit).reverse();
    return res.json(rows);
  } catch (err) {
    console.error('GET /api/readings error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// GET /api/readings/latest
router.get('/api/readings/latest', async (req, res) => {
  try {
    const device = deviceOf(req);
    if (pool) {
      const { rows } = await pool.query('SELECT * FROM readings WHERE $1::text IS NULL OR device_id = $1 ORDER BY recorded_at DESC LIMIT 1', [device]);
      return res.json(rows[0] || null);
    }
    return res.json(readLog(device).at(-1) || null);
  } catch (err) {
    console.error('GET /api/readings/latest error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// GET /api/readings/range?start=YYYY-MM-DDTHH:MM:SS&end=...
router.get('/api/readings/range', async (req, res) => {
  try {
    const { start, end } = req.query;
    const device = deviceOf(req);
    if (!start || !end) return res.status(400).json({ error: 'start and end query params required' });
    const startMs = Date.parse(start);
    const endMs = Date.parse(end);
    const maxRangeMs = 31 * 24 * 60 * 60 * 1000;
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs) {
      return res.status(400).json({ error: 'start and end must be valid dates, with start before end' });
    }
    if (endMs - startMs > maxRangeMs) {
      return res.status(400).json({ error: 'Requested range cannot exceed 31 days' });
    }
    if (pool) {
      const { rows } = await pool.query('SELECT * FROM readings WHERE recorded_at BETWEEN $1 AND $2 AND ($3::text IS NULL OR device_id = $3) ORDER BY recorded_at ASC', [start, end, device]);
      return res.json(rows);
    }
    const all = readLog(device);
    const filtered = all.filter(r => {
      const recordedAtMs = Date.parse(r.recorded_at);
      return Number.isFinite(recordedAtMs) && recordedAtMs >= startMs && recordedAtMs <= endMs;
    });
    return res.json(filtered);
  } catch (err) {
    console.error('GET /api/readings/range error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.get('/api/readings/health', async (req, res) => {
  if (!pool) return res.json({ ok: true, storage: 'file' });
  try {
    await pool.query('SELECT 1');
    return res.json({ ok: true, storage: 'postgres' });
  } catch (err) {
    return res.status(503).json({ ok: false, storage: 'postgres', error: 'Database unavailable' });
  }
});

module.exports = router;
