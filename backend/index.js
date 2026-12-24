const express = require('express');
const { pool } = require('./config');
const { rateLimiter } = require('./middleware/rateLimiter');
const { ensureSchema } = require('./lib/schema');

const app = express();
// Hosts such as Render put one proxy in front; without this every visitor would share its address
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));

app.use(rateLimiter);

app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: 'PowerTrack Backend API is running on port 3000.',
    frontend_url: 'http://localhost:5174',
    endpoints: [
      '/api/readings/health',
      '/api/readings',
      '/api/readings/latest',
      '/api/devices/relay'
    ]
  });
});

app.use(require('./routes/auth'));
app.use(require('./routes/readings'));
app.use(require('./routes/insights'));
app.use(require('./routes/tools'));
app.use(require('./routes/devices'));
app.use(require('./routes/reports'));
app.use(require('./routes/alerts'));

const port = process.env.PORT || 3000;

async function startServer() {
  // Apply the schema before accepting requests so a newly provisioned database
  // cannot receive telemetry before the tables and range-query index exist.
  if (pool) await ensureSchema();
  app.listen(port, '0.0.0.0', () => {
    console.log(`PowerTrack backend listening on port ${port} (0.0.0.0)`);
  });
}

if (require.main === module) startServer();

module.exports = { app };
