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
