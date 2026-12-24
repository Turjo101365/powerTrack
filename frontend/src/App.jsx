import React, { useEffect, useState, useCallback } from 'react'
import { formatNum } from './lib/format'
import { API } from './lib/api'
import { UsageReportChart } from './charts/UsageReportChart'
import { SensorDatalogReport } from './components/SensorDatalogReport'
import { SidebarNav } from './components/SidebarNav'
import { HomePage } from './pages/HomePage'
import { MonitoringPage } from './pages/MonitoringPage'
import { PredictionsPage } from './pages/PredictionsPage'

/* ===== 4. AI RECOMMENDATIONS & INSIGHTS PAGE ===== */
function RecommendationsPage({ recs }) {
  return (
    <div style={{ maxWidth: 850 }}>
      <div className="panel-card">
        <div className="panel-header">
          <div className="panel-title-area">
            <span className="panel-icon">💡</span>
            <div>
              <h3 className="panel-title">Prioritized AI Action Center</h3>
              <div className="panel-subtitle">Personalized energy-saving & fault prevention suggestions</div>
            </div>
          </div>
        </div>

        {recs.length ? (
          recs.map((r, i) => (
            <div className="rec-box" key={i} style={{ marginBottom: 18, padding: 20 }}>
              <div className={`rec-icon-wrapper ${r.level}`}>
                {r.level === 'warning' ? '⚠️' : r.level === 'high' ? '🚨' : '💡'}
              </div>
              <div className="rec-content-area" style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <h4>{r.level === 'high' ? 'High Consumption Alert' : r.level === 'warning' ? 'Anomaly Warning' : 'Energy Optimization'}</h4>
                  <span className={`nav-badge ${r.level === 'high' ? 'amber' : r.level === 'warning' ? 'green' : 'blue'}`}>
                    {r.level.toUpperCase()}
                  </span>
                </div>
                <p style={{ fontSize: '0.9rem', marginBottom: 14 }}>{r.text}</p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => alert('Simulating smart relay automation trigger...')}>
                    ⚡ Auto-Optimize Relay
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => alert('Recommendation acknowledged.')}>
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>✨</div>
            <div style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--text-title)' }}>All systems optimized!</div>
            <div style={{ fontSize: '0.85rem', marginTop: 4 }}>No actionable energy alerts at this time.</div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ===== 5. DEVICE & GRID MANAGEMENT PAGE ===== */
function DevicesPage() {
  const [deviceId, setDeviceId] = useState('')
  const [deviceLabel, setDeviceLabel] = useState('')
  const [relayState, setRelayState] = useState('ON')
  const [controlMode, setControlMode] = useState('AUTO')
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    fetch(`${API}/devices/relay`)
      .then(r => r.json())
      .then(d => {
        if (d.relay_state) setRelayState(d.relay_state)
        if (d.control_mode) setControlMode(d.control_mode)
      })
      .catch(() => {})
  }, [])

  async function toggleRelay() {
    const newState = relayState === 'ON' ? 'OFF' : 'ON'
    try {
      const r = await fetch(`${API}/devices/relay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relay_state: newState, control_mode: 'MANUAL', triggered_by: 'user-dashboard' })
      })
      const j = await r.json()
      if (j.ok && j.state) {
        setRelayState(j.state.relay_state)
        setControlMode(j.state.control_mode)
      }
    } catch {
      setRelayState(newState)
    }
  }

  async function registerDevice(e) {
    e.preventDefault()
    setMsg(null)
    if (!deviceId) return setMsg({ type: 'error', text: 'Device ID is required' })
    try {
      const r = await fetch(`${API}/devices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ device_id: deviceId, label: deviceLabel })
      })
      const j = await r.json()
      setMsg({ type: 'success', text: `Node ${deviceId} registered (${j.stored || 'ok'})` })
      setDeviceId('')
      setDeviceLabel('')
    } catch {
      setMsg({ type: 'error', text: 'Registration failed' })
    }
  }

  return (
    <div className="section-grid">
      <div className="main-col">
        {/* Device Inventory */}
        <div className="panel-card">
          <div className="panel-header">
            <div className="panel-title-area">
              <span className="panel-icon">🔌</span>
              <div>
                <h3 className="panel-title">Connected Smart Grid Inventory</h3>
                <div className="panel-subtitle">IoT Nodes, PZEM sensors, and automated relay modules (Phase 7)</div>
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Node ID</th>
                  <th>Type</th>
                  <th>Location / Label</th>
                  <th>Relay Control</th>
                  <th>Mode</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontWeight: '700', color: 'var(--brand-primary-light)' }}>esp32-main-01</td>
                  <td>ESP32 + PZEM-004T</td>
                  <td>Main Electrical Panel</td>
                  <td>
                    <button className={`btn btn-sm ${relayState === 'ON' ? 'btn-danger' : 'btn-success'}`} onClick={toggleRelay}>
                      {relayState === 'ON' ? 'Cut Power (Relay OFF)' : 'Restore Power (Relay ON)'}
                    </button>
                  </td>
                  <td>
                    <span className={`nav-badge ${controlMode === 'AUTO' ? 'blue' : 'amber'}`}>{controlMode}</span>
                  </td>
                  <td><span className={`nav-badge ${relayState === 'ON' ? 'green' : 'amber'}`}>{relayState === 'ON' ? 'Connected' : 'Power Cut'}</span></td>
                </tr>
                <tr>
                  <td style={{ fontWeight: '700', color: 'var(--brand-primary-light)' }}>esp32-hvac-02</td>
                  <td>Smart Relay Module</td>
                  <td>HVAC Air Conditioner</td>
                  <td>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Auto Peak Cut</span>
                  </td>
                  <td><span className="nav-badge blue">AUTO</span></td>
                  <td><span className="nav-badge blue">Standby</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="side-col">
        {/* Register Node Form */}
        <div className="panel-card">
          <div className="panel-header">
            <div className="panel-title-area">
              <span className="panel-icon">➕</span>
              <div>
                <h3 className="panel-title">Register IoT Sensor</h3>
                <div className="panel-subtitle">Add new ESP32 / PZEM node</div>
              </div>
            </div>
          </div>

          <form onSubmit={registerDevice}>
            <div className="form-field">
              <label className="form-label">Device ID *</label>
              <input className="form-input-text" placeholder="e.g. esp32-node-03" value={deviceId} onChange={e => setDeviceId(e.target.value)} />
            </div>
            <div className="form-field">
              <label className="form-label">Location / Label</label>
              <input className="form-input-text" placeholder="e.g. Kitchen Appliance Line" value={deviceLabel} onChange={e => setDeviceLabel(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Register Node</button>
            {msg && (
              <div style={{ marginTop: 12, padding: 10, borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', background: msg.type === 'success' ? 'var(--emerald-bg)' : 'var(--rose-bg)', color: msg.type === 'success' ? 'var(--emerald-main)' : 'var(--rose-main)' }}>
                {msg.text}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}

/* ===== 6. COST & TARIFF REPORTS PAGE ===== */
function ReportsPage({ bill, pred }) {
  const [tariffRate, setTariffRate] = useState(0.12)
  const dailyKwh = pred ? Number(pred.predicted_kwh || 0) : 12.5
  const monthlyEst = (dailyKwh * 30 * tariffRate).toFixed(2)

  return (
    <div style={{ maxWidth: 900 }}>
      <UsageReportChart height={320} />

      <SensorDatalogReport height={260} />

      <div className="panel-card">
        <div className="panel-header">
          <div className="panel-title-area">
            <span className="panel-icon">💰</span>
            <div>
              <h3 className="panel-title">Tariff & Electricity Bill Estimator</h3>
              <div className="panel-subtitle">Calculate projected costs based on custom local utility tariffs</div>
            </div>
          </div>
        </div>

        <div className="form-field" style={{ marginBottom: 24 }}>
          <label className="form-label">Utility Tariff Rate ($ per kWh): ${tariffRate}</label>
          <input type="range" min="0.05" max="0.50" step="0.01" value={tariffRate} onChange={e => setTariffRate(Number(e.target.value))} className="custom-slider" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          <div style={{ padding: 20, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: '700' }}>DAILY ESTIMATED CONSUMPTION</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-title)', marginTop: 4 }}>{formatNum(dailyKwh, 1)} kWh</div>
          </div>
          <div style={{ padding: 20, background: 'var(--emerald-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--emerald-border)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--emerald-main)', fontWeight: '700' }}>PROJECTED MONTHLY BILL</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--emerald-main)', marginTop: 4 }}>${monthlyEst}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===== MAIN APP SHELL ===== */
export default function App() {
  const [page, setPage] = useState('home')
  const [latest, setLatest] = useState(null)
  const [list, setList] = useState([])
  const [pred, setPred] = useState(null)
  const [bill, setBill] = useState(null)
  const [peakHours, setPeakHours] = useState(null)
  const [recs, setRecs] = useState([])
  const [anomaly, setAnomaly] = useState(null)
  const [isConnected, setIsConnected] = useState(true)
  const [telemetryStatus, setTelemetryStatus] = useState('loading')
  const [currentTime, setCurrentTime] = useState(new Date())

  const fetchAll = useCallback(() => {
    fetch(`${API}/readings/health`)
      .then(r => { setIsConnected(r.ok); return r.json() })
      .catch(() => setIsConnected(false))

    fetch(`${API}/readings/latest`).then(r => r.json()).then(setLatest).catch(() => setLatest(null))
    fetch(`${API}/readings?limit=50`)
      .then(async r => {
        if (!r.ok) throw new Error('Telemetry request failed')
        const readings = await r.json()
        if (!Array.isArray(readings)) throw new Error('Invalid telemetry response')
        setList(readings)
        setTelemetryStatus(readings.length ? 'ready' : 'empty')
      })
      .catch(() => {
        setList([])
        setLatest(null)
        setTelemetryStatus('unavailable')
      })
    fetch(`${API}/predictions/next-day`).then(r => r.json()).then(setPred).catch(() => {})
    fetch(`${API}/bill-estimate`).then(r => r.json()).then(setBill).catch(() => {})
    fetch(`${API}/predictions/peak-hours`).then(r => r.json()).then(setPeakHours).catch(() => {})
    fetch(`${API}/recommendations`).then(r => r.json()).then(d => setRecs(d.recommendations || [])).catch(() => {})
    fetch(`${API}/detect/anomaly`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(r => r.json()).then(setAnomaly).catch(() => {})
  }, [])

  useEffect(() => {
    fetchAll()
    const timer = setInterval(fetchAll, 10000)
    const clockTimer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => { clearInterval(timer); clearInterval(clockTimer); }
  }, [fetchAll])

  const titles = {
    home: 'Executive Overview',
    monitoring: 'Live Telemetry & Stream',
    predictions: 'AI Analytics & Forecasts',
    recommendations: 'AI Recommendations & Actions',
    devices: 'IoT Node & Relay Management',
    reports: 'Usage & Cost Reports'
  }

  const subtitles = {
    home: 'Real-time smart grid operations dashboard',
    monitoring: 'High-frequency voltage, current, and active load monitoring',
    predictions: 'Machine learning prediction models, solar simulation, and safety risk evaluation',
    recommendations: 'Prioritized insights to cut monthly bill and mitigate overload risks',
    devices: 'Control smart relays, register sensors, and configure load thresholds',
    reports: 'Present day, 7/15/30-day usage tracking, custom rate simulation, and bill estimates'
  }

  return (
    <div className="app-container">
      <SidebarNav page={page} setPage={setPage} isConnected={isConnected} />

      <div className="main-wrapper">
        <header className="top-header">
          <div className="header-title-area">
            <h2>{titles[page]}</h2>
            <p>{subtitles[page]}</p>
          </div>
          <div className="header-controls">
            <div className="clock-pill">🕒 {currentTime.toLocaleTimeString()}</div>
            <button className="btn btn-secondary btn-sm" onClick={fetchAll}>🔄 Refresh Data</button>
          </div>
        </header>

        <main className="page-container">
          {page === 'home' && (
            <HomePage latest={latest} list={list} pred={pred} bill={bill} peakHours={peakHours} recs={recs} anomaly={anomaly} isConnected={isConnected} telemetryStatus={telemetryStatus} setPage={setPage} />
          )}

          {page === 'monitoring' && (
            <MonitoringPage list={list} latest={latest} isConnected={isConnected} fetchAll={fetchAll} />
          )}

          {page === 'predictions' && (
            <PredictionsPage pred={pred} peakHours={peakHours} anomaly={anomaly} bill={bill} list={list} />
          )}

          {page === 'recommendations' && (
            <RecommendationsPage recs={recs} />
          )}

          {page === 'devices' && (
            <DevicesPage />
          )}

          {page === 'reports' && (
            <ReportsPage bill={bill} pred={pred} />
          )}
        </main>
      </div>
    </div>
  )
}
