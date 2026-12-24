// Stored alerts: raising, listing and closing them
const fs = require('fs');
const { pool, DATA_FILES } = require('../config');
const { parseJsonLog } = require('./store');

/** Newest first. With open = true only alerts that nobody closed yet */
async function listAlerts({ open = false, limit = 100 } = {}) {
  if (pool) {
    const { rows } = await pool.query(
      `SELECT id::text, device_id, description, severity, detected_at, resolved_at FROM alerts
       ${open ? 'WHERE resolved_at IS NULL' : ''} ORDER BY detected_at DESC, id DESC LIMIT $1`, [limit]);
    return rows;
  }
  const alerts = new Map();
  // Closing an alert adds a line with its id, so the log is never rewritten
  parseJsonLog(DATA_FILES.alerts, Infinity).forEach((row, line) => {
    const id = row.id || `line-${line + 1}`;
    alerts.set(id, { resolved_at: null, ...alerts.get(id), ...row, id });
  });
  return [...alerts.values()].reverse().filter(a => !open || !a.resolved_at).slice(0, limit);
}

/** Closes an alert; false when there is no open alert with this id */
async function resolveAlert(id) {
  const resolved_at = new Date().toISOString();
  if (pool) {
    if (!/^\d{1,9}$/.test(id)) return false;
    return (await pool.query('UPDATE alerts SET resolved_at = $2 WHERE id = $1 AND resolved_at IS NULL', [id, resolved_at])).rowCount > 0;
  }
  if (!(await listAlerts({ open: true, limit: Infinity })).some(a => a.id === id)) return false;
  fs.appendFileSync(DATA_FILES.alerts, JSON.stringify({ id, resolved_at }) + '\n');
  return true;
}

module.exports = { listAlerts, resolveAlert };
