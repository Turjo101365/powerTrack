// Reads and writes readings, predictions and alerts: in the database, or in log files without one
const crypto = require('crypto');
const fs = require('fs');
const { pool, DATA_FILES } = require('../config');

function parseJsonLog(filePath, limit) {
  if (!fs.existsSync(filePath)) return [];
  const lines = fs.readFileSync(filePath, 'utf8').trim().split('\n').filter(Boolean);
  const selected = lines.slice(-limit);
  return selected.map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

function parseLogLines(limit) {
  return parseJsonLog(DATA_FILES.readings, limit);
}

// Helper: get recent readings (ascending by recorded_at)
async function getRecentReadings(limit = 500, device_id = null) {
  if (pool) {
    const { rows } = await pool.query('SELECT * FROM readings WHERE $2::text IS NULL OR device_id = $2 ORDER BY recorded_at DESC LIMIT $1', [limit, device_id]);
    return rows.reverse();
  }
  // The log file is already oldest first
  return device_id ? parseLogLines(Infinity).filter(r => r.device_id === device_id).slice(-limit) : parseLogLines(limit);
}

async function savePrediction(predType, value, predicted_for) {
  const row = { prediction_type: predType, predicted_value: value, predicted_for: predicted_for, created_at: new Date().toISOString() };
  if (pool) {
    await pool.query('INSERT INTO predictions(prediction_type, predicted_value, predicted_for, created_at) VALUES($1,$2,$3,$4)', [row.prediction_type, row.predicted_value, row.predicted_for, row.created_at]);
    return;
  }
  fs.appendFileSync(DATA_FILES.predictions, JSON.stringify(row) + '\n');
}

async function saveAlert(device_id, description, severity='low') {
  const row = { device_id, description, severity, detected_at: new Date().toISOString() };
  if (pool) {
    await pool.query('INSERT INTO alerts(device_id, description, severity, detected_at) VALUES($1,$2,$3,$4)', [row.device_id, row.description, row.severity, row.detected_at]);
    return;
  }
  fs.appendFileSync(DATA_FILES.alerts, JSON.stringify({ id: crypto.randomUUID(), ...row }) + '\n');
}

module.exports = { parseJsonLog, parseLogLines, getRecentReadings, savePrediction, saveAlert };
