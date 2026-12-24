const fs = require('fs');
const path = require('path');
const { pool } = require('../config');

// Creates the tables and columns that are missing
async function ensureSchema() {
  if (!pool) return;
  try {
    const schemaPath = path.join(__dirname, '..', 'db_schema.sql');
    if (!fs.existsSync(schemaPath)) return;
    const schema = fs.readFileSync(schemaPath, 'utf8');
    // Split on semicolons and run statements sequentially to avoid pg multi-statement issues
    const statements = schema.split(/;\s*\r?\n/).map(s => s.trim()).filter(Boolean);
    for (const st of statements) {
      await pool.query(st);
    }
    await pool.query("ALTER TABLE devices ADD COLUMN IF NOT EXISTS device_id VARCHAR(50)");
    await pool.query("ALTER TABLE devices ADD COLUMN IF NOT EXISTS label VARCHAR(100)");
    await pool.query("ALTER TABLE devices ADD COLUMN IF NOT EXISTS registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()");
    await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_devices_device_id ON devices(device_id)");
    console.log('Database schema applied');
  } catch (err) {
    console.error('Failed to apply DB schema:', err.message || err);
  }
}

module.exports = { ensureSchema };
