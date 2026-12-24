// The API without a database: readings are kept in log files in a temporary folder.
const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'powertrack-'));
Object.assign(process.env, { DATA_DIR: dir, DATABASE_URL: '', SUPABASE_URL: '', RELAY_API_KEY: 'relay-key' });
const { app } = require('../index');

let server;
let base;
const call = async (method, url, body, headers = {}) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
};
/** Stores readings directly, oldest first: [recorded_at, watts] */
const store = rows => fs.writeFileSync(path.join(dir, 'readings.log'), rows
  .map(([recorded_at, power_watts]) => JSON.stringify({ device_id: 'esp32', voltage: 230, current: power_watts / 230, power_watts, recorded_at }) + '\n').join(''));

before(async () => {
  server = app.listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(() => store([]));
after(() => {
  server.close();
  server.closeAllConnections();
  fs.rmSync(dir, { recursive: true });
});

test('a reading is stored and becomes the latest one', async () => {
  const sent = { device_id: ' esp32 ', voltage: 231, current: '1.5', power_watts: 346.5 };
  assert.equal((await call('POST', '/api/readings', sent)).body.stored, 'file');
  const { body } = await call('GET', '/api/readings/latest');
  assert.deepEqual([body.device_id, body.current, body.power_watts], ['esp32', 1.5, 346.5]);
});

test('incomplete or impossible readings are refused', async () => {
  assert.equal((await call('POST', '/api/readings', { device_id: 'x', voltage: 1 })).status, 400);
  assert.equal((await call('POST', '/api/readings', { device_id: 'x', voltage: -1, current: 1, power_watts: 1 })).status, 422);
  assert.equal((await call('POST', '/api/readings', { device_id: 'x', voltage: 'abc', current: 1, power_watts: 1 })).status, 422);
});

test('the list is newest first and honours the limit', async () => {
  store([['2026-12-01T00:00:00Z', 100], ['2026-12-01T01:00:00Z', 200], ['2026-12-01T02:00:00Z', 300]]);
  assert.deepEqual((await call('GET', '/api/readings?limit=2')).body.map(r => r.power_watts), [300, 200]);
  assert.equal((await call('GET', '/api/readings?limit=0')).status, 400);
});

test('a range returns only the readings inside it, up to 31 days', async () => {
  store([['2026-12-01T00:00:00Z', 1], ['2026-12-02T00:00:00Z', 2], ['2026-12-03T00:00:00Z', 3]]);
  assert.deepEqual((await call('GET', '/api/readings/range?start=2026-12-01T12:00:00Z&end=2026-12-02T12:00:00Z')).body.map(r => r.power_watts), [2]);
  assert.equal((await call('GET', '/api/readings/range?start=2026-12-02&end=2026-12-01')).status, 400);
  assert.equal((await call('GET', '/api/readings/range?start=2026-10-01&end=2026-12-01')).status, 400);
});

test('the bill follows the average load', async () => {
  store([['2026-12-01T00:00:00Z', 500], ['2026-12-01T01:00:00Z', 1500]]);
  const { body } = await call('GET', '/api/bill-estimate?tariff=10');
  assert.equal(body.monthly_kwh, 720);
  assert.equal(body.estimate, 7200);
  assert.equal((await call('GET', '/api/bill-estimate?tariff=-1')).status, 400);
});

test('a sudden jump is reported as an anomaly', async () => {
  store([...Array.from({ length: 40 }, (_, i) => [new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(), 100 + (i % 5)]), ['2026-12-01T01:00:00Z', 900]]);
  const { body } = await call('POST', '/api/detect/anomaly', {});
  assert.equal(body.isAnomaly, true);
  assert.equal(body.value, 900);
});

test('switching the relay needs the key', async () => {
  assert.equal((await call('POST', '/api/devices/relay', { relay_state: 'OFF' })).status, 401);
  const { body } = await call('POST', '/api/devices/relay', { relay_state: 'off' }, { 'x-relay-api-key': 'relay-key' });
  assert.equal(body.state.relay_state, 'OFF');
  assert.equal((await call('GET', '/api/devices/relay')).body.relay_state, 'OFF');
});

test('the z-score series runs from oldest to newest', async () => {
  store([['2026-12-01T00:00:00Z', 100], ['2026-12-01T01:00:00Z', 200], ['2026-12-01T02:00:00Z', 300]]);
  const { body } = await call('GET', '/api/analytics/zscores');
  assert.deepEqual(body.points.map(p => p.power_watts), [100, 200, 300]);
});

test('peak hours are given in Dhaka time', async () => {
  store([['2026-12-01T03:00:00Z', 100], ['2026-12-01T14:30:00Z', 900], ['2026-12-01T18:10:00Z', 200]]);
  const { body } = await call('GET', '/api/predictions/peak-hours');
  assert.deepEqual(body.peak_hours, [20]);
});

test('unknown relay commands are refused and change nothing', async () => {
  const key = { 'x-relay-api-key': 'relay-key' };
  await call('POST', '/api/devices/relay', { relay_state: 'ON', control_mode: 'AUTO' }, key);
  for (const bad of [{}, { relay_state: 'MAYBE' }, { relay_state: 1 }, { relay_state: 'OFF', control_mode: 'X' }]) {
    assert.equal((await call('POST', '/api/devices/relay', bad, key)).status, 400);
  }
  const { body } = await call('GET', '/api/devices/relay');
  assert.deepEqual([body.relay_state, body.control_mode], ['ON', 'AUTO']);
});

test('the solar simulator accepts only sensible numbers', async () => {
  const { body } = await call('POST', '/api/simulate/solar', { solar_kw: '2', tariff: 10 });
  assert.equal(Math.round(body.monthlySavingsDollars), 2520);
  assert.equal((await call('POST', '/api/simulate/solar', { solar_kw: -3 })).status, 400);
  assert.equal((await call('POST', '/api/simulate/solar', { tariff: 'cheap' })).status, 400);
});

test('a visitor is stopped after 300 requests in a minute', async () => {
  let last;
  for (let i = 0; i < 301; i += 1) last = await call('GET', '/api/devices/relay');
  assert.equal(last.status, 429);
});
