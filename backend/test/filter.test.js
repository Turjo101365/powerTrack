const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, reset, store, call } = require('./server');

before(start);
beforeEach(reset);
after(stop);

const day = '2026-12-01T';
const watts = async url => (await call('GET', url)).body.map(r => r.power_watts);

test('the readings of one device can be asked for on their own', async () => {
  await store([['ac', `${day}00:00:00Z`, 900], ['fridge', `${day}01:00:00Z`, 100], ['ac', `${day}02:00:00Z`, 950], ['fridge', `${day}03:00:00Z`, 110]]);
  assert.deepEqual(await watts('/api/readings?device_id=ac'), [950, 900]);
  assert.deepEqual(await watts('/api/readings?device_id=ac&limit=1'), [950]);
  assert.deepEqual(await watts('/api/readings'), [110, 950, 100, 900]);
  assert.deepEqual(await watts(`/api/readings/range?start=${day}00:30:00Z&end=${day}04:00:00Z&device_id=fridge`), [100, 110]);
  assert.equal((await call('GET', '/api/readings/latest?device_id=ac')).body.power_watts, 950);
  assert.equal((await call('GET', '/api/readings/latest?device_id=nobody')).body, null);
});
