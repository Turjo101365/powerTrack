// The relay of every device. Commands are stored, so a restart does not switch the power back on.
const fs = require('fs');
const { pool, DATA_FILES } = require('../config');
const { parseJsonLog } = require('./store');

// Sketches that do not say who they are belong to the main panel
const MAIN_DEVICE = 'esp32-main-01';

async function getRelay(device_id = MAIN_DEVICE) {
  let stored;
  if (pool) stored = (await pool.query('SELECT device_id, relay_state, control_mode, last_action_by, last_updated FROM relay_states WHERE device_id = $1', [device_id])).rows[0];
  else stored = parseJsonLog(DATA_FILES.relays, Infinity).findLast(row => row.device_id === device_id);
  return stored || { device_id, relay_state: 'ON', control_mode: 'AUTO', last_action_by: 'system', last_updated: null };
}

/** Map of device_id to its stored relay state */
async function getRelays() {
  const rows = pool ? (await pool.query('SELECT device_id, relay_state, control_mode FROM relay_states')).rows : parseJsonLog(DATA_FILES.relays, Infinity);
  return new Map(rows.map(row => [row.device_id, row]));
}

/** Changes the relay state ('ON' or 'OFF'), the control mode ('AUTO' or 'MANUAL'), or both */
async function setRelay(device_id = MAIN_DEVICE, { relay_state, control_mode, last_action_by }) {
  const before = await getRelay(device_id);
  const row = {
    device_id,
    relay_state: relay_state || before.relay_state,
    control_mode: control_mode || before.control_mode,
    last_action_by,
    last_updated: new Date().toISOString()
  };
  if (pool) {
    await pool.query(
      `INSERT INTO relay_states(device_id, relay_state, control_mode, last_action_by, last_updated) VALUES($1,$2,$3,$4,$5)
       ON CONFLICT (device_id) DO UPDATE SET relay_state = EXCLUDED.relay_state, control_mode = EXCLUDED.control_mode,
         last_action_by = EXCLUDED.last_action_by, last_updated = EXCLUDED.last_updated`,
      Object.values(row)
    );
  } else {
    fs.appendFileSync(DATA_FILES.relays, JSON.stringify(row) + '\n');
  }
  return row;
}

module.exports = { getRelay, getRelays, setRelay };
