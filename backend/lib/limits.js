// The highest load a device may draw before an alert is raised
const fs = require('fs');
const { pool, DATA_FILES } = require('../config');
const { parseJsonLog } = require('./store');

/** Map of device_id to watts; devices without a limit are not in it */
async function getLimits() {
  if (pool) {
    const { rows } = await pool.query('SELECT device_id, max_watts FROM device_limits');
    return new Map(rows.map(r => [r.device_id, r.max_watts]));
  }
  const limits = new Map();
  for (const { device_id, max_watts } of parseJsonLog(DATA_FILES.limits, Infinity)) max_watts == null ? limits.delete(device_id) : limits.set(device_id, max_watts);
  return limits;
}

/** Sets the limit; null removes it */
async function setLimit(device_id, max_watts) {
  if (!pool) return fs.appendFileSync(DATA_FILES.limits, JSON.stringify({ device_id, max_watts }) + '\n');
  if (max_watts == null) return pool.query('DELETE FROM device_limits WHERE device_id = $1', [device_id]);
  return pool.query('INSERT INTO device_limits(device_id, max_watts) VALUES($1,$2) ON CONFLICT (device_id) DO UPDATE SET max_watts = EXCLUDED.max_watts', [device_id, max_watts]);
}

module.exports = { getLimits, setLimit };
