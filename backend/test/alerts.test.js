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
