const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, reset, store, call } = require('./server');

before(start);
beforeEach(reset);
after(stop);

const report = async query => (await call('GET', `/api/reports/monthly?${query}`)).body;

test('the month adds up per day and per device', async () => {
  await call('POST', '/api/devices', { device_id: 'ac', label: 'Bedroom AC' });
  await store([
    ['ac', '2026-11-03T04:00:00Z', 1000], ['fridge', '2026-11-03T04:00:00Z', 100],
    ['ac', '2026-11-03T05:00:00Z', 2000], ['fridge', '2026-11-03T06:00:00Z', 100],
    ['ac', '2026-11-04T04:00:00Z', 500], ['ac', '2026-11-04T05:00:00Z', 500]
  ]);
  const body = await report('month=2026-11&tariff=10');
  // AC: 1.5 kWh and 0.5 kWh; fridge: 100 W for two hours; the night in between has no readings
  assert.equal(body.total_kwh, 2.2);
  assert.equal(body.total_cost, 22);
  assert.equal(body.days.length, 30);
  assert.deepEqual(body.days[2], { day: '2026-11-03', kwh: 1.7, cost: 17 });
  assert.deepEqual(body.days[3], { day: '2026-11-04', kwh: 0.5, cost: 5 });
  assert.deepEqual(body.devices.map(d => [d.device_id, d.label, d.kwh, d.share]), [['ac', 'Bedroom AC', 2, 0.909], ['fridge', null, 0.2, 0.091]]);
});

test('days follow the clock at home, not UTC', async () => {
  // 18:30 UTC on 31 October is already 1 November in Dhaka
  await store([['ac', '2026-10-31T18:30:00Z', 1000], ['ac', '2026-10-31T19:30:00Z', 1000]]);
  assert.equal((await report('month=2026-11')).days[0].kwh, 1);
  assert.equal((await report('month=2026-10')).total_kwh, 0);
});

test('a month without readings is empty and a wrong month is refused', async () => {
  const body = await report('month=2025-02');
  assert.deepEqual([body.total_kwh, body.days.length, body.devices], [0, 28, []]);
  assert.equal((await report('')).days.length > 0, true);
  for (const query of ['month=2026-13', 'month=november', 'month=2026-11&tariff=-1']) assert.equal((await call('GET', `/api/reports/monthly?${query}`)).status, 400);
});

test('the month can be downloaded for a spreadsheet', async () => {
  await store([['ac', '2026-11-01T04:00:00Z', 1000], ['ac', '2026-11-01T05:00:00Z', 1000]]);
  const { headers, body } = await call('GET', '/api/reports/monthly?month=2026-11&tariff=10&format=csv');
  assert.match(headers.get('content-disposition'), /powertrack-2026-11\.csv/);
  const lines = body.trim().split('\r\n');
  assert.deepEqual([lines.length, lines[0], lines[1], lines.at(-1)], [32, 'day,kwh,cost', '2026-11-01,1,10', 'total,1,10']);
});
