// Fault risk and the solar simulator
const express = require('express');
const { getRecentReadings, saveAlert } = require('../lib/store');
const { finiteNumber } = require('../lib/numbers');

const router = express.Router();

// Phase 6.2: Electrical Fault & Fire Risk Framing
router.get('/api/detect/fault-risk', async (req, res) => {
  try {
    const latest = (await getRecentReadings(1))[0];
    if (!latest) return res.json({ faultRisk: false, riskLevel: 'low', message: 'No readings available' });
    const power = Number(latest.power_watts || 0);
    const voltage = Number(latest.voltage || 0);
    const isOvercurrent = power > 400;
    const isVoltageSag = voltage < 205 && power > 200;
    const faultRisk = isOvercurrent || isVoltageSag;
    const riskLevel = isOvercurrent ? 'high' : isVoltageSag ? 'medium' : 'low';
    
    if (faultRisk && req.query.persist_alert === 'true') {
      await saveAlert(latest.device_id || 'esp32-main-01', `Fault Risk Warning: ${power}W at ${voltage}V`, riskLevel);
    }
    return res.json({ faultRisk, riskLevel, power, voltage, timestamp: latest.recorded_at });
  } catch (err) {
    console.error('GET /api/detect/fault-risk error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

// Phase 6.3: Solar & Battery What-If Simulator
router.post('/api/simulate/solar', (req, res) => {
  try {
    const body = req.body || {};
    const [solar_kw, battery_kwh, tariff] = [['solar_kw', 3], ['battery_kwh', 5], ['tariff', 0.12]]
      .map(([key, fallback]) => (body[key] == null ? fallback : finiteNumber(body[key])));
    if ([solar_kw, battery_kwh, tariff].some(value => value == null || value < 0)) {
      return res.status(400).json({ error: 'solar_kw, battery_kwh and tariff must be finite non-negative numbers' });
    }
    const solarGenerationKwhDaily = solar_kw * 4.2; // 4.2 peak sun hours
    const monthlySolarKwh = solarGenerationKwhDaily * 30;
    const monthlySavingsDollars = monthlySolarKwh * tariff;
    const co2OffsetMonthlyKg = monthlySolarKwh * 0.82;
    return res.json({
      solar_kw,
      battery_kwh,
      solarGenerationKwhDaily,
      monthlySavingsDollars,
      co2OffsetMonthlyKg
    });
  } catch (err) {
    console.error('POST /api/simulate/solar error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
