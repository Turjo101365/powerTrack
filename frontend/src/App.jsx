import React, { useEffect, useState, useCallback } from 'react'
import { formatNum } from './lib/format'
import { API } from './lib/api'
import { UsageReportChart } from './charts/UsageReportChart'
import { SensorDatalogReport } from './components/SensorDatalogReport'
import { SidebarNav } from './components/SidebarNav'
import { HomePage } from './pages/HomePage'
import { MonitoringPage } from './pages/MonitoringPage'
import { PredictionsPage } from './pages/PredictionsPage'
import { RecommendationsPage } from './pages/RecommendationsPage'
import { DevicesPage } from './pages/DevicesPage'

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
