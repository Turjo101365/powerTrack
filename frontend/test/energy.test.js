const { test } = require('node:test')
const assert = require('node:assert/strict')

const at = (device_id, time, power_watts) => ({ device_id, recorded_at: `2026-12-01T${time}:00Z`, power_watts })

test('devices that send in turns are added up', async () => {
  const { estimateKwh } = await import('../src/lib/energy.js')
  const readings = [at('ac', '10:00', 1000), at('fridge', '10:01', 100), at('ac', '11:00', 1000), at('fridge', '11:01', 100)]
  assert.equal(Math.round(estimateKwh(readings) * 1000), 1100)
  assert.equal(estimateKwh([]), 0)
  assert.equal(estimateKwh(null), 0)
})

test('nothing is counted while a device was silent for more than 2 hours', async () => {
  const { estimateKwh } = await import('../src/lib/energy.js')
  assert.equal(estimateKwh([at('ac', '10:00', 1000), at('ac', '14:00', 1000)]), 0)
})
