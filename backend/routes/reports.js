// Reports about a longer time
const express = require('express');
const { finiteNumber } = require('../lib/numbers');
const { currentMonth, monthlyReport } = require('../lib/monthly');

const router = express.Router();

// GET /api/reports/monthly?month=YYYY-MM&tariff=0.12, with &format=csv as a file for a spreadsheet
router.get('/api/reports/monthly', async (req, res) => {
  try {
    const month = req.query.month == null ? currentMonth() : String(req.query.month);
    if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ error: 'month must look like 2026-12' });
    const tariff = req.query.tariff == null ? 0.12 : finiteNumber(req.query.tariff);
    if (tariff == null || tariff < 0) return res.status(400).json({ error: 'tariff must be a finite non-negative number' });
    const report = await monthlyReport(month, tariff);
    if (req.query.format !== 'csv') return res.json(report);
    const lines = [['day', 'kwh', 'cost'], ...report.days.map(d => [d.day, d.kwh, d.cost]), ['total', report.total_kwh, report.total_cost]];
    return res.type('text/csv').attachment(`powertrack-${month}.csv`).send(lines.map(line => line.join(',') + '\r\n').join(''));
  } catch (err) {
    console.error('GET /api/reports/monthly error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
