const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, reset, store, call, minutesAgo } = require('./server');

before(start);
beforeEach(reset);
after(stop);

const key = { 'x-relay-api-key': 'relay-key' };
const alerts = async (query = '') => (await call('GET', `/api/alerts${query}`)).body;

test('a saved alert can be listed and closed once', async () => {
  await store([['ac', minutesAgo(1), 900]]);
  await call('GET', '/api/detect/fault-risk?persist_alert=true');
  const [alert] = await alerts('?status=open');
  assert.deepEqual([alert.device_id, alert.severity, alert.resolved_at], ['ac', 'high', null]);

  assert.equal((await call('POST', `/api/alerts/${alert.id}/resolve`)).status, 401);
  assert.equal((await call('POST', `/api/alerts/${alert.id}/resolve`, {}, key)).status, 200);
  assert.equal((await call('POST', `/api/alerts/${alert.id}/resolve`, {}, key)).status, 404);
  assert.deepEqual(await alerts('?status=open'), []);
  const [closed] = await alerts();
  assert.deepEqual([closed.id, closed.device_id, Boolean(closed.resolved_at)], [alert.id, 'ac', true]);
});

test('unknown alerts and wrong limits are refused', async () => {
  assert.equal((await call('POST', '/api/alerts/abc/resolve', {}, key)).status, 404);
  assert.equal((await call('GET', '/api/alerts?limit=0')).status, 400);
});

test('a load above the limit raises one alert until it is closed', async () => {
  const send = power_watts => call('POST', '/api/readings', { device_id: 'ac', voltage: 230, current: 1, power_watts });
  assert.equal((await call('PUT', '/api/devices/ac/limit', { max_watts: 1000 }, key)).status, 200);
  await send(1000);
  assert.deepEqual(await alerts(), []);
  await send(1200);
  await send(1300);
  const [alert, ...more] = await alerts();
  assert.equal(more.length, 0);
  assert.match(alert.description, /1200 W.*1000 W/);

  await call('POST', `/api/alerts/${alert.id}/resolve`, {}, key);
  await send(1400);
  assert.equal((await alerts('?status=open')).length, 1);
});

test('a limit shows in the device list, survives a new registration and can be removed', async () => {
  const limit = async () => (await call('GET', '/api/devices')).body[0].max_watts;
  await call('POST', '/api/devices', { device_id: 'ac', label: 'AC' });
  assert.equal(await limit(), null);
  await call('PUT', '/api/devices/ac/limit', { max_watts: 1500 }, key);
  await call('POST', '/api/devices', { device_id: 'ac', label: 'AC' });
  assert.equal(await limit(), 1500);
  await call('PUT', '/api/devices/ac/limit', { max_watts: null }, key);
  assert.equal(await limit(), null);
});

test('a limit needs the key and a positive number', async () => {
  assert.equal((await call('PUT', '/api/devices/ac/limit', { max_watts: 5 })).status, 401);
  for (const body of [{}, { max_watts: 0 }, { max_watts: 'x' }]) assert.equal((await call('PUT', '/api/devices/ac/limit', body, key)).status, 400);
});
