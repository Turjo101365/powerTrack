const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, reset, call } = require('./server');

before(start);
beforeEach(reset);
after(stop);

const key = { 'x-relay-api-key': 'relay-key' };
const relay = async (query = '') => (await call('GET', `/api/devices/relay${query}`)).body;

test('every device has its own relay', async () => {
  const { body } = await call('POST', '/api/devices/relay', { device_id: 'ac', relay_state: 'off', control_mode: 'manual', triggered_by: 'me' }, key);
  assert.deepEqual([body.state.device_id, body.state.relay_state, body.state.control_mode, body.state.last_action_by], ['ac', 'OFF', 'MANUAL', 'me']);
  assert.equal((await relay('?device_id=ac')).relay_state, 'OFF');
  assert.equal((await relay('?device_id=fridge')).relay_state, 'ON');
});

test('a sketch that does not name itself gets the relay of the main panel', async () => {
  await call('POST', '/api/devices/relay', { relay_state: 'OFF' }, key);
  assert.deepEqual([(await relay()).device_id, (await relay()).relay_state], ['esp32-main-01', 'OFF']);
  assert.equal((await relay('?device_id=esp32-main-01')).relay_state, 'OFF');
});

test('changing only the mode leaves the power as it is', async () => {
  await call('POST', '/api/devices/relay', { device_id: 'ac', relay_state: 'OFF' }, key);
  await call('POST', '/api/devices/relay', { device_id: 'ac', control_mode: 'MANUAL' }, key);
  const state = await relay('?device_id=ac');
  assert.deepEqual([state.relay_state, state.control_mode], ['OFF', 'MANUAL']);
});

test('impossible commands are refused', async () => {
  for (const body of [{}, { relay_state: 'maybe' }, { control_mode: 'x' }, { relay_state: 'ON', device_id: 'x'.repeat(51) }, { relay_state: 'ON', device_id: 7 }])
    assert.equal((await call('POST', '/api/devices/relay', body, key)).status, 400);
});

test('the device list shows the state of every relay', async () => {
  await call('POST', '/api/devices', { device_id: 'fridge' });
  await call('POST', '/api/devices', { device_id: 'ac' });
  await call('POST', '/api/devices/relay', { device_id: 'ac', relay_state: 'OFF', control_mode: 'MANUAL' }, key);
  const devices = (await call('GET', '/api/devices')).body.map(d => [d.device_id, d.relay_state, d.control_mode]).sort();
  assert.deepEqual(devices, [['ac', 'OFF', 'MANUAL'], ['fridge', 'ON', 'AUTO']]);
});
