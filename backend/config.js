// Settings from the environment, the database connection and where data goes without one
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_KEY;
const RELAY_API_KEY = process.env.RELAY_API_KEY;
// Where readings go when there is no database
const DATA_DIR = process.env.DATA_DIR || __dirname;
const DATA_FILES = {
  readings: path.join(DATA_DIR, 'readings.log'),
  predictions: path.join(DATA_DIR, 'predictions.log'),
  alerts: path.join(DATA_DIR, 'alerts.log'),
  devices: path.join(DATA_DIR, 'devices.log'),
  relays: path.join(DATA_DIR, 'relays.log')
};

if (pool) {
  pool.on('error', err => console.error('Postgres pool error:', err.message || err));
}

module.exports = { pool, SUPABASE_URL, SUPABASE_KEY, RELAY_API_KEY, DATA_FILES };
