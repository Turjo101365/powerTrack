import { useState } from 'react'
import { request } from '../lib/api'
import { usePolling } from '../lib/usePolling'
import { formatDate, formatTime } from '../lib/format'

const SEVERITY = { high: 'rose', medium: 'amber', low: 'blue' }

/* ===== Alerts that were raised, with the open ones first in mind ===== */
export function AlertsPage({ onChange }) {
  const [view, setView] = useState('open')
  const { data: alerts, status, reload } = usePolling(view === 'open' ? '/alerts?status=open' : '/alerts', 5000)
  const [error, setError] = useState(null)

  async function close(id) {
    setError(null)
    try {
      await request(`/alerts/${encodeURIComponent(id)}/resolve`, { method: 'POST' })
    } catch (err) {
      setError(err.message)
    }
    reload()
    onChange()
  }

  const empty = status === 'unavailable' ? 'The alerts could not be loaded.' : status === 'loading' ? 'Loading alerts...' : view === 'open' ? 'No open alerts. Set a limit for a device to be warned when it draws too much.' : 'No alerts so far.'

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-area">
          <span className="panel-icon">🔔</span>
          <div>
            <h3 className="panel-title">Alerts</h3>
            <div className="panel-subtitle">Loads above the limit, faults and anomalies</div>
          </div>
        </div>
        <div className="segmented-control">
          {[['open', 'Open'], ['all', 'All']].map(([key, label]) => (
            <button key={key} className={`segmented-btn ${view === key ? 'active' : ''}`} aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>
          ))}
        </div>
      </div>

      {error && <div className="notice error" role="alert">{error}</div>}
      {!alerts?.length ? <p className="alerts-empty">{empty}</p> : (
        <div className="table-responsive">
          <table className="custom-table">
            <thead><tr><th>Time</th><th>Device</th><th>Alert</th><th>Severity</th><th>State</th></tr></thead>
            <tbody>
              {alerts.map(a => (
                <tr key={a.id}>
                  <td>{formatDate(a.detected_at)} {formatTime(a.detected_at)}</td>
                  <td className="device-name">{a.device_id}</td>
                  <td>{a.description}</td>
                  <td><span className={`nav-badge ${SEVERITY[a.severity] || 'blue'}`}>{a.severity || 'info'}</span></td>
                  <td>{a.resolved_at ? 'Closed' : <button className="btn btn-secondary btn-sm" onClick={() => close(a.id)}>Close</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
