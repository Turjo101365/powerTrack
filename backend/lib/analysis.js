// Forecast, peak hours and anomalies from the stored readings
const { HOME_TIME_ZONE } = require('../config');
const { getRecentReadings } = require('./store');
const { mean, stddev } = require('./numbers');

async function calculateNextDayPrediction() {
  const readings = await getRecentReadings(500);
  if (!readings.length) return { predicted_kwh: 0 };
  const avgPower = mean(readings.map(r => Number(r.power_watts || 0)));
  return { predicted_kwh: (avgPower * 24) / 1000 };
}

// The hour on the clock at home, whatever time zone the server runs in (hosts use UTC)
const homeHour = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: HOME_TIME_ZONE });
const hourOfDay = time => Number(homeHour.format(new Date(time)));

async function calculatePeakHours() {
  const readings = await getRecentReadings(2000);
  if (!readings.length) return { peak_hours: [] };
  const hours = Array.from({ length: 24 }, () => []);
  readings.forEach(r => hours[hourOfDay(r.recorded_at)].push(Number(r.power_watts || 0)));
  const avgByHour = hours.map(hourReadings => mean(hourReadings));
  const maxAvg = Math.max(...avgByHour);
  return { peak_hours: avgByHour.map((value, hour) => value === maxAvg ? hour : null).filter(hour => hour !== null), maxAvg };
}

async function analyzeAnomaly(reading) {
  const latest = reading || (await getRecentReadings(1))[0];
  if (!latest) return null;
  const readings = (await getRecentReadings(200)).map(r => Number(r.power_watts || 0));
  const m = mean(readings);
  const s = stddev(readings);
  const value = Number(latest.power_watts || 0);
  const z = s > 0 ? Math.abs((value - m) / s) : 0;
  return { isAnomaly: z > 3, z, value, mean: m, stddev: s, device_id: latest.device_id || 'unknown' };
}

module.exports = { calculateNextDayPrediction, calculatePeakHours, analyzeAnomaly };
