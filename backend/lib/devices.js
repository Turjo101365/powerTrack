// The list of devices: what was registered, together with what each device last sent
const { pool, DATA_FILES } = require('../config');
const { parseJsonLog, parseLogLines } = require('./store');
const { getLimits } = require('./limits');
const { getRelays } = require('./relays');

// A device that has been silent for longer than this counts as offline
const ONLINE_MS = 5 * 60_000;

/** Newest registration of every device, newest first */
async function registeredDevices() {
  if (pool) {
    const { rows } = await pool.query(
      'SELECT device_id, label, relay_pin, is_essential, current_state, registered_at FROM devices ORDER BY registered_at DESC NULLS LAST, id DESC'
    );
    return rows;
  }
  const newest = new Map();
  // The log keeps every registration, and the last one counts
  for (const row of parseJsonLog(DATA_FILES.devices, Infinity).reverse()) if (!newest.has(row.device_id)) newest.set(row.device_id, row);
  return [...newest.values()];
}

/** Last reading of every device that ever sent one */
async function lastReadings() {
  if (pool) {
    // Jumps from device to device in the index, so it stays quick with millions of readings
    const { rows } = await pool.query(`
      WITH RECURSIVE ids AS (
        (SELECT device_id FROM readings ORDER BY device_id LIMIT 1)
        UNION ALL
        SELECT (SELECT r.device_id FROM readings r WHERE r.device_id > ids.device_id ORDER BY r.device_id LIMIT 1) FROM ids WHERE ids.device_id IS NOT NULL
      )
      SELECT last.* FROM ids CROSS JOIN LATERAL (
        SELECT device_id, power_watts, recorded_at FROM readings WHERE device_id = ids.device_id ORDER BY recorded_at DESC LIMIT 1
      ) last`);
    return rows;
  }
  const last = new Map();
  for (const row of parseLogLines(Infinity)) last.set(row.device_id, row);
  return [...last.values()];
}

/** Registered devices first, then devices that send readings but were never registered */
async function listDevices(limit) {
  const [registered, readings, limits, relays] = await Promise.all([registeredDevices(), lastReadings(), getLimits(), getRelays()]);
  const last = new Map(readings.map(r => [r.device_id, r]));
  const known = new Set(registered.map(d => d.device_id));
  const unknown = readings.filter(r => !known.has(r.device_id)).map(r => ({
    device_id: r.device_id, label: null, relay_pin: null, is_essential: true, current_state: 'on', registered_at: null
  }));

  return [...registered, ...unknown].slice(0, limit).map(device => {
    const reading = last.get(device.device_id);
    return {
      ...device,
      max_watts: limits.get(device.device_id) ?? null,
      relay_state: relays.get(device.device_id)?.relay_state || 'ON',
      control_mode: relays.get(device.device_id)?.control_mode || 'AUTO',
      last_seen: reading ? new Date(reading.recorded_at).toISOString() : null,
      power_watts: reading ? Number(reading.power_watts) : null,
      online: Boolean(reading) && Date.now() - new Date(reading.recorded_at).getTime() < ONLINE_MS
    };
  });
}

module.exports = { listDevices };
