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
  relays: path.join(DATA_DIR, 'relays.log'),
  limits: path.join(DATA_DIR, 'limits.log')
};

if (pool) {
  pool.on('error', err => console.error('Postgres pool error:', err.message || err));
}

// Days and hours follow the clock at home, whatever time zone the server runs in (hosts use UTC)
const HOME_TIME_ZONE = process.env.HOME_TIME_ZONE || 'Asia/Dhaka';

module.exports = { pool, HOME_TIME_ZONE, SUPABASE_URL, SUPABASE_KEY, RELAY_API_KEY, DATA_FILES };
