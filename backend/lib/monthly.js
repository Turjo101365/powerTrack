// Energy used per day and per device in one month, from the stored readings
const { pool, HOME_TIME_ZONE } = require('../config');
const { parseLogLines } = require('./store');
const { listDevices } = require('./devices');

// Longer gaps mean the device was off or offline; nothing is counted for them
const MAX_GAP_HOURS = 2;

const homeDay = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: HOME_TIME_ZONE });
const dayOf = time => homeDay.format(new Date(time));
const currentMonth = () => dayOf(Date.now()).slice(0, 7);

/** [{ device_id, day, kwh }]: the average of two readings times the time between them, counted on the day of the later one */
async function dailyEnergy(month) {
  if (pool) {
    const { rows } = await pool.query(
      `SELECT device_id, to_char(recorded_at AT TIME ZONE $2, 'YYYY-MM-DD') AS day, SUM((power_watts + before_watts) / 2 * hours) / 1000 AS kwh
       FROM (
         SELECT device_id, recorded_at, power_watts,
           LAG(power_watts) OVER device AS before_watts,
           EXTRACT(EPOCH FROM recorded_at - LAG(recorded_at) OVER device)::float / 3600 AS hours
         FROM readings
         WHERE recorded_at >= ($1 || '-01')::timestamp AT TIME ZONE $2
           AND recorded_at < (($1 || '-01')::timestamp + INTERVAL '1 month') AT TIME ZONE $2
         WINDOW device AS (PARTITION BY device_id ORDER BY recorded_at)
       ) steps
       WHERE hours > 0 AND hours <= $3
       GROUP BY 1, 2`,
      [month, HOME_TIME_ZONE, MAX_GAP_HOURS]
    );
    return rows;
  }

  const totals = new Map();
  const last = new Map();
  const readings = parseLogLines(Infinity)
    .map(r => ({ ...r, time: Date.parse(r.recorded_at) }))
    .filter(r => Number.isFinite(r.time) && dayOf(r.time).startsWith(month))
    .sort((a, b) => a.time - b.time);
  for (const r of readings) {
    const before = last.get(r.device_id);
    last.set(r.device_id, r);
    const hours = before ? (r.time - before.time) / 3_600_000 : 0;
    if (!(hours > 0) || hours > MAX_GAP_HOURS) continue;
    const key = JSON.stringify([r.device_id, dayOf(r.time)]);
    totals.set(key, (totals.get(key) || 0) + (r.power_watts + before.power_watts) / 2 * hours / 1000);
  }
  return [...totals].map(([key, kwh]) => { const [device_id, day] = JSON.parse(key); return { device_id, day, kwh }; });
}

/** The bill of a month ('YYYY-MM'); days in the future are left out */
async function monthlyReport(month, tariff) {
  const [energy, devices] = await Promise.all([dailyEnergy(month), listDevices(Infinity)]);
  const labels = new Map(devices.map(d => [d.device_id, d.label]));
  const perDay = new Map();
  const perDevice = new Map();
  for (const { device_id, day, kwh } of energy) {
    perDay.set(day, (perDay.get(day) || 0) + kwh);
    perDevice.set(device_id, (perDevice.get(device_id) || 0) + kwh);
  }
  const total = energy.reduce((sum, row) => sum + row.kwh, 0);
  const round = value => Math.round(value * 1000) / 1000;

  const [year, monthNumber] = month.split('-').map(Number);
  const today = dayOf(Date.now());
  const days = Array.from({ length: new Date(Date.UTC(year, monthNumber, 0)).getUTCDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
    .filter(day => day <= today)
    .map(day => ({ day, kwh: round(perDay.get(day) || 0), cost: round((perDay.get(day) || 0) * tariff) }));

  return {
    month, tariff,
    total_kwh: round(total),
    total_cost: round(total * tariff),
    days,
    devices: [...perDevice].sort((a, b) => b[1] - a[1]).map(([device_id, kwh]) => ({
      device_id, label: labels.get(device_id) || null, kwh: round(kwh), cost: round(kwh * tariff), share: total ? round(kwh / total) : 0
    }))
  };
}

module.exports = { currentMonth, monthlyReport };
