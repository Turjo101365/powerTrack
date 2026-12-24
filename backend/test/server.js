// Starts the API for a test file. Data goes to a temporary folder, or to the
// (empty) database in TEST_DATABASE_URL, so the same tests cover both.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'powertrack-'));
Object.assign(process.env, { DATA_DIR: dir, DATABASE_URL: process.env.TEST_DATABASE_URL || '', SUPABASE_URL: '', RELAY_API_KEY: 'relay-key', HOME_TIME_ZONE: 'Asia/Dhaka' });
const { app } = require('../index');
const { pool } = require('../config');
const { ensureSchema } = require('../lib/schema');

let server;
let base;

async function start() {
  if (pool) await ensureSchema();
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
}

async function stop() {
  server.close();
  server.closeAllConnections();
  if (pool) await pool.end();
  fs.rmSync(dir, { recursive: true });
}

/** Forgets everything that was stored */
async function reset() {
  if (pool) return pool.query('TRUNCATE readings, predictions, alerts, devices, relay_states, device_limits');
  for (const file of fs.readdirSync(dir)) fs.rmSync(path.join(dir, file));
}

/** Stores readings directly: [device_id, recorded_at, watts] */
async function store(rows) {
  const readings = rows.map(([device_id, recorded_at, power_watts]) => ({ device_id, voltage: 230, current: power_watts / 230, power_watts, recorded_at }));
  if (!pool) return fs.appendFileSync(path.join(dir, 'readings.log'), readings.map(r => JSON.stringify(r) + '\n').join(''));
  for (const r of readings) await pool.query('INSERT INTO readings(device_id, voltage, current, power_watts, recorded_at) VALUES($1,$2,$3,$4,$5)', [r.device_id, r.voltage, r.current, r.power_watts, r.recorded_at]);
}

async function call(method, url, body, headers = {}) {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text };
}

const minutesAgo = n => new Date(Date.now() - n * 60_000).toISOString();

module.exports = { start, stop, reset, store, call, minutesAgo };
