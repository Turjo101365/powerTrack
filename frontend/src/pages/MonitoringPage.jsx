import { useState } from 'react'
import { formatTime, formatDate, formatNum } from '../lib/format'
import { downloadCsv } from '../lib/csv'
import { usePolling } from '../lib/usePolling'
import { DevicePicker } from '../components/DevicePicker'
import { PowerChart } from '../charts/PowerChart'
import { ZScoreChart } from '../charts/ZScoreChart'

/* ===== 2. LIVE MONITORING PAGE ===== */
export function MonitoringPage({ list: allReadings, latest: newest, isConnected, fetchAll }) {
  // '' shows all devices together
  const [device, setDevice] = useState('')
  const own = usePolling(device ? `/readings?limit=50&device_id=${encodeURIComponent(device)}` : null)
  const list = device ? [...(own.data || [])].reverse() : allReadings
  const latest = device ? list.at(-1) : newest
  const refresh = () => (device ? own.reload() : fetchAll())

  const [searchTerm, setSearchTerm] = useState('')
  const [limit, setLimit] = useState(50)

  const filtered = list.filter(r => (r.device_id || '').toLowerCase().includes(searchTerm.toLowerCase()))

  const voltage = latest ? Number(latest.voltage || 0) : 0
  const current = latest ? Number(latest.current || 0) : 0
  const watts = latest ? Number(latest.power_watts || 0) : 0
  const pf = (voltage > 0 && current > 0) ? Math.min(1, watts / (voltage * current)).toFixed(2) : '—'

  // The rows of the table, with the same filter
  const exportCsv = () => downloadCsv(`powertrack-readings-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['recorded_at', 'device_id', 'voltage', 'current', 'power_watts'],
    ...filtered.map(r => [r.recorded_at, r.device_id, r.voltage, r.current, r.power_watts])
  ])

  const [chartMode, setChartMode] = useState('power') // 'power' | 'zscore' | 'combined'

  return (
    <div>
      <DevicePicker value={device} onChange={setDevice} />

      {/* Gauge Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header"><span className="kpi-title">Active Power (W)</span><div className="kpi-icon-badge blue">⚡</div></div>
          <div className="kpi-value">{formatNum(watts, 1)} <span className="kpi-unit">W</span></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header"><span className="kpi-title">RMS Voltage (V)</span><div className="kpi-icon-badge emerald">🔋</div></div>
          <div className="kpi-value">{formatNum(voltage, 1)} <span className="kpi-unit">V</span></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header"><span className="kpi-title">RMS Current (A)</span><div className="kpi-icon-badge amber">🔌</div></div>
          <div className="kpi-value">{formatNum(current, 2)} <span className="kpi-unit">A</span></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header"><span className="kpi-title">Power Factor (PF)</span><div className="kpi-icon-badge indigo">⚖️</div></div>
          <div className="kpi-value">{pf} <span className="kpi-unit">cos φ</span></div>
        </div>
      </div>

      {/* Main Chart Card with View Switcher */}
      <div className="panel-card">
        <div className="panel-header">
          <div className="panel-title-area">
            <span className="panel-icon">{chartMode === 'zscore' ? '🛡️' : '📈'}</span>
            <div>
              <h3 className="panel-title">
                {chartMode === 'power' && 'Real-Time Power Demand Curve (W)'}
                {chartMode === 'zscore' && 'Z-Score Statistical Anomaly Graph (σ)'}
                {chartMode === 'combined' && 'Dual Telemetry: Power Load & Z-Score Anomaly Stream'}
              </h3>
              <div className="panel-subtitle">Streaming live telemetry from connected IoT smart sensors</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div className="chart-tab-switcher">
              <button className={`chart-tab-btn ${chartMode === 'power' ? 'active' : ''}`} onClick={() => setChartMode('power')}>
                ⚡ Power (W)
              </button>
              <button className={`chart-tab-btn ${chartMode === 'zscore' ? 'active' : ''}`} onClick={() => setChartMode('zscore')}>
                🛡️ Z-Score (σ)
              </button>
              <button className={`chart-tab-btn ${chartMode === 'combined' ? 'active' : ''}`} onClick={() => setChartMode('combined')}>
                📊 Dual View
              </button>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={refresh}>🔄 Refresh</button>
          </div>
        </div>

        {chartMode === 'power' && <PowerChart data={list.slice(-limit)} height={280} />}
        {chartMode === 'zscore' && <ZScoreChart data={list.slice(-limit)} height={320} initialThreshold={3.0} />}
        {chartMode === 'combined' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--brand-primary)', marginBottom: 8 }}>
                ⚡ Active Power Demand (Watts)
              </div>
              <PowerChart data={list.slice(-limit)} height={220} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--brand-primary)', marginBottom: 8 }}>
                🛡️ Standardized Z-Score Anomaly Curve (Sigma σ)
              </div>
              <ZScoreChart data={list.slice(-limit)} height={280} initialThreshold={3.0} />
            </div>
          </div>
        )}
      </div>

      {/* Data Table Panel */}
      <div className="panel-card">
        <div className="panel-header">
          <div className="panel-title-area">
            <span className="panel-icon">📑</span>
            <div>
              <h3 className="panel-title">Live Sensor Data Log</h3>
              <div className="panel-subtitle">Filter and inspect recorded grid telemetry</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <input className="form-input-text" style={{ width: 200, padding: '6px 12px' }} placeholder="Search Device ID..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            <button className="btn btn-secondary btn-sm" onClick={exportCsv} disabled={!filtered.length}>📥 Export CSV</button>
          </div>
        </div>

        <div className="table-responsive" style={{ maxHeight: 380, overflowY: 'auto' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Recorded At</th>
                <th>Device ID</th>
                <th>Voltage (V)</th>
                <th>Current (A)</th>
                <th>Power (W)</th>
                <th>Apparent (VA)</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                [...filtered].reverse().map((r, i) => {
                  const va = (Number(r.voltage || 0) * Number(r.current || 0)).toFixed(1)
                  return (
                    <tr key={i}>
                      <td>{formatDate(r.recorded_at)} {formatTime(r.recorded_at)}</td>
                      <td style={{ fontWeight: 600, color: 'var(--brand-primary-light)' }}>{r.device_id || 'esp-01'}</td>
                      <td>{formatNum(r.voltage, 1)}</td>
                      <td>{formatNum(r.current, 2)}</td>
                      <td style={{ fontWeight: 700, color: 'var(--text-title)' }}>{formatNum(r.power_watts, 1)}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{va}</td>
                    </tr>
                  )
                })
              ) : (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8' }}>No matching telemetry records found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
