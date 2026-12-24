/* ===== Usage Report Helpers ===== */
export function dateKey(ts) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function hourOf(ts) {
  return new Date(ts).getHours()
}

// Estimates energy (kWh) from a set of {recorded_at, power_watts} samples using
// trapezoidal integration of power over time. Gaps larger than 2 hours (device
// offline / no samples) are skipped so they don't get counted as usage.
export function estimateKwh(readings) {
  if (!readings || readings.length < 2) return 0
  const sorted = [...readings].sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at))
  let wattHours = 0
  for (let i = 1; i < sorted.length; i++) {
    const t0 = new Date(sorted[i - 1].recorded_at).getTime()
    const t1 = new Date(sorted[i].recorded_at).getTime()
    const hrs = (t1 - t0) / 3600000
    if (!(hrs > 0) || hrs > 2) continue
    const avgW = (Number(sorted[i - 1].power_watts || 0) + Number(sorted[i].power_watts || 0)) / 2
    wattHours += avgW * hrs
  }
  return wattHours / 1000
}
