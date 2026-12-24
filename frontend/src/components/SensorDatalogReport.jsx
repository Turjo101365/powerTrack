import { useEffect, useState, useCallback } from 'react'
import { formatTime, formatNum } from '../lib/format'
import { API } from '../lib/api'
import { PieChart, DEVICE_COLORS } from '../charts/PieChart'
import { TelemetryDataState } from './TelemetryDataState'
import { estimateKwh } from '../lib/energy'

/* ===== Live Sensor Datalog Report (rolling feed + device usage share pie chart) ===== */
export function SensorDatalogReport({ height = 220 }) {
  const [logData, setLogData] = useState([])
  const [dataStatus, setDataStatus] = useState('loading')
  const [lastFetched, setLastFetched] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadLog = useCallback(() => {
    setLoading(true)
    fetch(`${API}/readings?limit=150`)
      .then(async r => {
        if (!r.ok) throw new Error('Datalog request failed')
        const data = await r.json()
        if (!Array.isArray(data)) throw new Error('Invalid datalog response')
        return data
      })
      .then(data => {
        setLogData(data)
        setDataStatus(data.length ? 'ready' : 'empty')
        setLastFetched(new Date())
      })
      .catch(() => {
        setLogData([])
        setDataStatus('unavailable')
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadLog()
    const timer = setInterval(loadLog, 5000) // near real-time datalog polling
    return () => clearInterval(timer)
  }, [loadLog])

  const sorted = [...logData].sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at))
  const latestEntries = [...sorted].reverse().slice(0, 8)

  // Device-wise energy share within the fetched window
  const byDevice = {}
  sorted.forEach(r => {
    const id = r.device_id || 'esp-pzem-01'
    if (!byDevice[id]) byDevice[id] = []
    byDevice[id].push(r)
  })
  const deviceIds = Object.keys(byDevice)
  const pieData = deviceIds
    .map((id, i) => ({
      label: id,
      value: estimateKwh(byDevice[id]) || byDevice[id].reduce((a, r) => a + Number(r.power_watts || 0), 0) / 1000,
      color: DEVICE_COLORS[i % DEVICE_COLORS.length]
    }))
    .filter(d => d.value > 0)
  const totalPieVal = pieData.reduce((a, d) => a + d.value, 0)

  // Rough sampling interval from timestamps
  let avgIntervalSec = null
  if (sorted.length > 1) {
    const diffs = []
    for (let i = 1; i < sorted.length; i++) {
      const dt = (new Date(sorted[i].recorded_at) - new Date(sorted[i - 1].recorded_at)) / 1000
      if (dt > 0 && dt < 3600) diffs.push(dt)
    }
    if (diffs.length) avgIntervalSec = diffs.reduce((a, b) => a + b, 0) / diffs.length
  }

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-area">
          <span className="panel-icon">🛰️</span>
          <div>
            <h3 className="panel-title">Live Sensor Datalog Report</h3>
            <div className="panel-subtitle">Rolling raw telemetry feed &amp; device-wise usage share</div>
          </div>
        </div>
        <span className={`nav-badge ${loading ? 'amber' : 'green'}`}>{loading ? '● Syncing' : '● Live'}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
        <div style={{ padding: 16, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>SAMPLES IN WINDOW</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-title)' }}>{sorted.length}</div>
        </div>
        <div style={{ padding: 16, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>ACTIVE DEVICES</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-title)' }}>{deviceIds.length}</div>
        </div>
        <div style={{ padding: 16, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>AVG LOG INTERVAL</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-title)' }}>{avgIntervalSec ? `${formatNum(avgIntervalSec, 1)}s` : '—'}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 24, alignItems: 'start' }}>
        <div className="table-responsive" style={{ maxHeight: height, overflowY: 'auto' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Recorded At</th>
                <th>Device ID</th>
                <th>Voltage</th>
                <th>Current</th>
                <th>Power (W)</th>
              </tr>
            </thead>
            <tbody>
              {latestEntries.length ? (
                latestEntries.map((r, i) => (
                  <tr key={i}>
                    <td>{formatTime(r.recorded_at)}</td>
                    <td style={{ fontWeight: 600, color: 'var(--brand-primary-light)' }}>{r.device_id || 'esp-01'}</td>
                    <td>{formatNum(r.voltage, 1)} V</td>
                    <td>{formatNum(r.current, 2)} A</td>
                    <td style={{ fontWeight: 700, color: 'var(--text-title)' }}>{formatNum(r.power_watts, 1)} W</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8' }}>No live samples yet</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--brand-primary)', marginBottom: 12 }}>
            ⚡ Device Usage Share
          </div>
          {dataStatus === 'ready' && pieData.length
            ? <PieChart data={pieData} size={200} thickness={30} centerLabel={formatNum(totalPieVal, 2)} centerSublabel="kWh (window)" />
            : <TelemetryDataState status={dataStatus} height={200} label="device usage chart" />}
        </div>
      </div>

      <div style={{ marginTop: 12, fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'right' }}>
        {lastFetched ? `Last synced ${formatTime(lastFetched)}` : ''}
      </div>
    </div>
  )
}
