// Forecast, peak hours and anomalies from the stored readings
const { HOME_TIME_ZONE } = require('../config');
const { getRecentReadings } = require('./store');
const { mean, stddev } = require('./numbers');

/** Power of the whole home: the average of each device, added up. Devices send their readings one after another, so an average over all of them would be the load of a single device. */
function totalPower(readings) {
  const devices = new Map();
  for (const r of readings) devices.set(r.device_id, [...(devices.get(r.device_id) || []), Number(r.power_watts || 0)]);
  return [...devices.values()].reduce((sum, watts) => sum + mean(watts), 0);
}

async function calculateNextDayPrediction() {
  const readings = await getRecentReadings(500);
  if (!readings.length) return { predicted_kwh: 0 };
  return { predicted_kwh: (totalPower(readings) * 24) / 1000 };
}

// The hour on the clock at home, whatever time zone the server runs in (hosts use UTC)
const homeHour = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: HOME_TIME_ZONE });
const hourOfDay = time => Number(homeHour.format(new Date(time)));

async function calculatePeakHours() {
  const readings = await getRecentReadings(2000);
  if (!readings.length) return { peak_hours: [] };
  const hours = Array.from({ length: 24 }, () => []);
  readings.forEach(r => hours[hourOfDay(r.recorded_at)].push(r));
  const avgByHour = hours.map(totalPower);
  const maxAvg = Math.max(...avgByHour);
  return { peak_hours: avgByHour.map((value, hour) => value === maxAvg ? hour : null).filter(hour => hour !== null), maxAvg };
}

async function analyzeAnomaly(reading) {
  const latest = reading || (await getRecentReadings(1))[0];
  if (!latest) return null;
  // A device is compared with itself: next to a fridge every air conditioner would look like a fault
  const readings = (await getRecentReadings(200, latest.device_id)).map(r => Number(r.power_watts || 0));
  const m = mean(readings);
  const s = stddev(readings);
  const value = Number(latest.power_watts || 0);
  const z = s > 0 ? Math.abs((value - m) / s) : 0;
  return { isAnomaly: z > 3, z, value, mean: m, stddev: s, device_id: latest.device_id || 'unknown' };
}

module.exports = { calculateNextDayPrediction, calculatePeakHours, analyzeAnomaly };
