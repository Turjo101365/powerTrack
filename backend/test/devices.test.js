const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, reset, store, call, minutesAgo } = require('./server');

before(start);
beforeEach(reset);
after(stop);

const list = async () => (await call('GET', '/api/devices')).body;

test('a registered device shows what it last sent and that it is online', async () => {
  await call('POST', '/api/devices', { device_id: 'kitchen', label: 'Kitchen' });
  await store([['kitchen', minutesAgo(3), 100], ['kitchen', minutesAgo(1), 250]]);
  const [device] = await list();
  assert.deepEqual([device.device_id, device.label, device.power_watts, device.online], ['kitchen', 'Kitchen', 250, true]);
});

test('a silent device is offline', async () => {
  await store([['pump', minutesAgo(30), 90]]);
  await call('POST', '/api/devices', { device_id: 'new', label: 'Never sent anything' });
  const devices = Object.fromEntries((await list()).map(d => [d.device_id, d]));
  assert.equal(devices.pump.online, false);
  assert.deepEqual([devices.new.online, devices.new.last_seen, devices.new.power_watts], [false, null, null]);
});

test('registering a device again changes it instead of adding a second one', async () => {
  await call('POST', '/api/devices', { device_id: 'kitchen', label: 'Kitchen' });
  await call('POST', '/api/devices', { device_id: 'kitchen', label: 'Dining room' });
  assert.deepEqual((await list()).map(d => d.label), ['Dining room']);
});

test('a device that sends readings is listed even if nobody registered it', async () => {
  await store([['esp32-main-01', minutesAgo(1), 400]]);
  const [device] = await list();
  assert.deepEqual([device.device_id, device.registered_at, device.online], ['esp32-main-01', null, true]);
});

test('forecast, bill and carbon count all devices together', async () => {
  // Two devices that take turns sending: together they draw 1100 W, not the average of 550 W
  await store([3, 2, 1].flatMap(n => [['ac', minutesAgo(2 * n), 1000], ['fridge', minutesAgo(2 * n - 1), 100]]));
  assert.equal((await call('GET', '/api/predictions/next-day')).body.predicted_kwh, 26.4);
  assert.equal(Math.round((await call('GET', '/api/bill-estimate?tariff=1')).body.estimate), 792);
  assert.equal((await call('GET', '/api/carbon-footprint')).body.dailyKwh, 26.4);
});

test('the peak hour is the hour with the highest load of all devices together', async () => {
  // Dhaka is 6 hours ahead: at 10:00 two devices draw 600 W each, at 15:00 one draws 900 W
  await store([['ac', '2026-12-01T04:00:00Z', 600], ['heater', '2026-12-01T04:01:00Z', 600], ['ac', '2026-12-01T09:00:00Z', 900]]);
  const { body } = await call('GET', '/api/predictions/peak-hours');
  assert.deepEqual([body.peak_hours, body.maxAvg], [[10], 1200]);
});

test('a strong device among weak ones is no anomaly', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => ['fridge', minutesAgo(60 - i), 100 + (i % 3)]);
  await store([...rows, ...[4, 3, 2].map(n => ['kettle', minutesAgo(n), 2000 + n])]);
  assert.equal((await call('POST', '/api/detect/anomaly', {})).body.isAnomaly, false);
  await store([['fridge', minutesAgo(1), 600]]);
  assert.deepEqual([(await call('POST', '/api/detect/anomaly', {})).body].map(a => [a.device_id, a.isAnomaly]), [['fridge', true]]);
});
