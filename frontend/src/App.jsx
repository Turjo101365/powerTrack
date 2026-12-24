import React, { useEffect, useState, useCallback } from 'react'
import { API } from './lib/api'
import { usePolling } from './lib/usePolling'
import { SessionButton } from './components/SessionButton'
import { SidebarNav } from './components/SidebarNav'
import { HomePage } from './pages/HomePage'
import { MonitoringPage } from './pages/MonitoringPage'
import { PredictionsPage } from './pages/PredictionsPage'
import { RecommendationsPage } from './pages/RecommendationsPage'
import { DevicesPage } from './pages/DevicesPage'
import { AlertsPage } from './pages/AlertsPage'
import { ReportsPage } from './pages/ReportsPage'

/* ===== MAIN APP SHELL ===== */
export default function App() {
  const [page, setPage] = useState('home')
  // Only matters on phones, where the menu slides in
  const [menuOpen, setMenuOpen] = useState(false)
  const openPage = name => { setPage(name); setMenuOpen(false) }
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

  const { data: session, reload: reloadSession } = usePolling('/auth/me', 60000)

  const { data: openAlerts, reload: reloadAlerts } = usePolling('/alerts?status=open')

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
        // The API sends the newest first; charts and tables expect the oldest first
        setList([...readings].reverse())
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
    alerts: 'Alerts',
    reports: 'Usage & Cost Reports'
  }

  const subtitles = {
    home: 'Real-time smart grid operations dashboard',
    monitoring: 'High-frequency voltage, current, and active load monitoring',
    predictions: 'Machine learning prediction models, solar simulation, and safety risk evaluation',
    recommendations: 'Prioritized insights to cut monthly bill and mitigate overload risks',
    devices: 'Control smart relays, register sensors, and configure load thresholds',
    alerts: 'Devices above their limit, faults and anomalies',
    reports: 'Present day, 7/15/30-day usage tracking, custom rate simulation, and bill estimates'
  }

  return (
    <div className="app-container">
      <SidebarNav page={page} setPage={openPage} open={menuOpen} isConnected={isConnected} openAlerts={openAlerts?.length || 0} />

      {menuOpen && <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />}

      <div className="main-wrapper">
        <header className="top-header">
          <button className="btn btn-secondary btn-sm menu-button" aria-label="Menu" aria-expanded={menuOpen} aria-controls="sidebar" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className="header-title-area">
            <h2>{titles[page]}</h2>
            <p>{subtitles[page]}</p>
          </div>
          <div className="header-controls">
            <div className="clock-pill">🕒 {currentTime.toLocaleTimeString()}</div>
            <button className="btn btn-secondary btn-sm" aria-label="Refresh data" onClick={fetchAll}>🔄 <span className="btn-label">Refresh Data</span></button>
            <SessionButton session={session} onChange={reloadSession} />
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

          {page === 'alerts' && (
            <AlertsPage onChange={reloadAlerts} />
          )}

          {page === 'reports' && (
            <ReportsPage bill={bill} pred={pred} />
          )}
        </main>
      </div>
    </div>
  )
}
