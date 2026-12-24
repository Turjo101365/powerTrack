// Forecast, anomalies, bill, recommendations and carbon
const express = require('express');
const { getRecentReadings, saveAlert } = require('../lib/store');
const { finiteNumber, mean, stddev } = require('../lib/numbers');
const { calculateNextDayPrediction, calculatePeakHours, analyzeAnomaly } = require('../lib/analysis');

const router = express.Router();

// These read-only endpoints are safe for dashboard polling. Prediction/alert
// history should be written by a scheduled job or an explicit action instead.
router.get('/api/predictions/next-day', async (req, res) => {
  try {
    return res.json(await calculateNextDayPrediction());
  } catch (err) {
    console.error('GET /api/predictions/next-day error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.get('/api/predictions/peak-hours', async (req, res) => {
  try {
    return res.json(await calculatePeakHours());
  } catch (err) {
    console.error('GET /api/predictions/peak-hours error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.post('/api/detect/anomaly', async (req, res) => {
  try {
    const anomaly = await analyzeAnomaly(req.body?.reading);
    if (!anomaly) return res.status(400).json({ error: 'no reading provided or available' });
    if (anomaly.isAnomaly && req.body?.persist_alert === true) {
      await saveAlert(anomaly.device_id, `Anomalous power reading: ${anomaly.value}W (z=${anomaly.z.toFixed(2)})`, 'medium');
    }
    return res.json(anomaly);
  } catch (err) {
    console.error('POST /api/detect/anomaly error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// Phase 4: Full Z-Score Series Telemetry for Graphical Visualization
router.get('/api/analytics/zscores', async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit || '50', 10), 10), 500);
    const threshold = parseFloat(req.query.threshold || '3.0') || 3.0;
    const rawReadings = await getRecentReadings(limit);
    if (!rawReadings.length) {
      return res.json({ mean: 0, stddev: 0, threshold, points: [], anomalyCount: 0, warningCount: 0 });
    }
    const powers = rawReadings.map(r => Number(r.power_watts || 0));
    const m = mean(powers);
    const s = stddev(powers);

    let anomalyCount = 0;
    let warningCount = 0;
    const points = rawReadings.map(r => {
      const val = Number(r.power_watts || 0);
      const rawZ = s > 0 ? (val - m) / s : 0;
      const absZ = Math.abs(rawZ);
      const isAnomaly = absZ >= threshold;
      const isWarning = !isAnomaly && absZ >= 2.0;
      if (isAnomaly) anomalyCount++;
      if (isWarning) warningCount++;
      return {
        recorded_at: r.recorded_at,
        device_id: r.device_id,
        power_watts: val,
        z: parseFloat(rawZ.toFixed(3)),
        abs_z: parseFloat(absZ.toFixed(3)),
        isAnomaly,
        isWarning
      };
    });

    return res.json({
      mean: parseFloat(m.toFixed(2)),
      stddev: parseFloat(s.toFixed(2)),
      threshold,
      anomalyCount,
      warningCount,
      points
    });
  } catch (err) {
    console.error('GET /api/analytics/zscores error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// Phase 5: bill estimation
router.get('/api/bill-estimate', async (req, res) => {
  try {
    const tariff = req.query.tariff == null ? 0.12 : finiteNumber(req.query.tariff);
    if (tariff == null || tariff < 0) return res.status(400).json({ error: 'tariff must be a finite non-negative number' });
    const p = await calculateNextDayPrediction();
    const daily_kwh = Number(p.predicted_kwh||0);
    const monthly_kwh = daily_kwh * 30;
    const estimate = monthly_kwh * tariff;
    return res.json({ monthly_kwh, estimate, tariff });
  } catch (err) {
    console.error('GET /api/bill-estimate error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// Phase 5: recommendations (rule-based)
router.get('/api/recommendations', async (req, res) => {
  try {
    const p = await calculateNextDayPrediction();
    const a = await calculatePeakHours();
    const recs = [];
    if ((p.predicted_kwh||0) > 10) recs.push({ level: 'high', text: `High predicted consumption tomorrow: ${ (p.predicted_kwh||0).toFixed(2) } kWh — consider turning off non-essential devices during peak hours.` });
    if ((a.peak_hours||[]).length) recs.push({ level: 'info', text: `Predicted peak hours: ${ (a.peak_hours||[]).join(', ') }` });
    // check recent anomalies
    const anomaly = await analyzeAnomaly();
    if (anomaly?.isAnomaly) recs.push({ level: 'warning', text: `Anomaly detected: ${anomaly.value}W (z=${anomaly.z.toFixed(2)}) — inspect connected devices.` });
    return res.json({ recommendations: recs });
  } catch (err) {
    console.error('GET /api/recommendations error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// Phase 6.1: Carbon Footprint Tracking
router.get('/api/carbon-footprint', async (req, res) => {
  try {
    const readings = await getRecentReadings(500);
    const avgPower = mean(readings.map(r => Number(r.power_watts || 0)));
    const dailyKwh = (avgPower * 24) / 1000;
    const gridFactor = 0.82; // kg CO2 per kWh
    const dailyCo2Kg = dailyKwh * gridFactor;
    const weeklyCo2Kg = dailyCo2Kg * 7;
    const co2SavedKg = dailyCo2Kg * 0.18; // 18% savings with AI optimization
    return res.json({ dailyKwh, dailyCo2Kg, weeklyCo2Kg, co2SavedKg, gridFactor });
  } catch (err) {
    console.error('GET /api/carbon-footprint error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
