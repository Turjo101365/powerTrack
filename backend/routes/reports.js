// Reports about a longer time
const express = require('express');
const { finiteNumber } = require('../lib/numbers');
const { currentMonth, monthlyReport } = require('../lib/monthly');

const router = express.Router();

// GET /api/reports/monthly?month=YYYY-MM&tariff=0.12
router.get('/api/reports/monthly', async (req, res) => {
  try {
    const month = req.query.month == null ? currentMonth() : String(req.query.month);
    if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ error: 'month must look like 2026-12' });
    const tariff = req.query.tariff == null ? 0.12 : finiteNumber(req.query.tariff);
    if (tariff == null || tariff < 0) return res.status(400).json({ error: 'tariff must be a finite non-negative number' });
    return res.json(await monthlyReport(month, tariff));
  } catch (err) {
    console.error('GET /api/reports/monthly error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
