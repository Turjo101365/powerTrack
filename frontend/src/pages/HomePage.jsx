import { formatTime, formatNum } from '../lib/format'
import { PowerChart } from '../charts/PowerChart'
import { PieChart, DEVICE_COLORS } from '../charts/PieChart'
import { TelemetryDataState } from '../components/TelemetryDataState'
import { UsageReportChart } from '../charts/UsageReportChart'

/* ===== 1. HOME / OVERVIEW PAGE ===== */
export function HomePage({ latest, list, pred, bill, peakHours, recs, anomaly, isConnected, telemetryStatus, setPage }) {
  const currentW = latest ? Number(latest.power_watts || 0) : 0
  const voltage = latest ? Number(latest.voltage || 0) : 0
  const voltageOk = Math.abs(voltage - 230) <= 23 // 230 V plus or minus 10%
  const currentA = latest ? Number(latest.current || 0) : 0
  const devicePower = list.reduce((groups, reading) => {
    const id = reading.device_id || 'esp-pzem-01'
    if (!groups[id]) groups[id] = []
    groups[id].push(Number(reading.power_watts || 0))
    return groups
  }, {})
  const telemetryPieData = Object.entries(devicePower)
    .map(([id, watts], index) => ({
      label: id,
      value: watts.reduce((sum, value) => sum + value, 0) / watts.length,
      color: DEVICE_COLORS[index % DEVICE_COLORS.length]
    }))
    .filter(item => item.value > 0)
  const totalAverageWatts = telemetryPieData.reduce((sum, item) => sum + item.value, 0)

  return (
    <>
      {/* Executive Hero Banner */}
      <div className="hero-banner">
        <div className="hero-content">
          <h1>Smart Grid Operations Hub</h1>
          <p>Real-time AI monitoring, predictive load forecasting, and automated energy optimizations for your facility.</p>
          <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setPage('monitoring')}>
              📈 View Live Streams
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setPage('predictions')}>
              🧠 Open AI Analytics
            </button>
          </div>
        </div>
        <div className="hero-metrics">
          <div className="hero-pill">
            <div className="hero-pill-value">{peakHours?.peak_hours?.length ? `${peakHours.peak_hours[0]}:00` : '—'}</div>
            <div className="hero-pill-label">Peak Hour</div>
          </div>
          <div className="hero-pill">
            <div className="hero-pill-value">${bill ? formatNum(bill.estimate, 2) : '0.00'}</div>
            <div className="hero-pill-label">Est. Bill / Mo</div>
          </div>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Active Power Load</span>
            <div className="kpi-icon-badge blue">⚡</div>
          </div>
          <div className="kpi-value">
            {formatNum(currentW, 1)} <span className="kpi-unit">Watts</span>
          </div>
          <div className="kpi-footer">
            <span className={`kpi-trend-pill ${currentW > 250 ? 'down' : 'up'}`}>
              {currentW > 250 ? '↑ High Draw' : '↓ Normal'}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>Live reading</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Next-Day Forecast</span>
            <div className="kpi-icon-badge indigo">🔮</div>
          </div>
          <div className="kpi-value">
            {pred ? formatNum(pred.predicted_kwh, 2) : '—'} <span className="kpi-unit">kWh</span>
          </div>
          <div className="kpi-footer">
            <span className="kpi-trend-pill neutral">Estimate</span>
            <span style={{ color: 'var(--text-muted)' }}>Recent average load × 24 h</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Grid Voltage & Current</span>
            <div className="kpi-icon-badge emerald">🔋</div>
          </div>
          <div className="kpi-value">
            {formatNum(voltage, 1)}<span className="kpi-unit">V</span> / {formatNum(currentA, 2)}<span className="kpi-unit">A</span>
          </div>
          <div className="kpi-footer">
            <span className={`kpi-trend-pill ${voltage && !voltageOk ? 'down' : 'up'}`}>{!voltage ? 'No reading' : voltageOk ? 'Voltage normal' : 'Voltage out of range'}</span>
            <span style={{ color: 'var(--text-muted)' }}>PZEM-004T</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Anomaly Status</span>
            <div className="kpi-icon-badge amber">🛡️</div>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.4rem' }}>
            {anomaly && anomaly.isAnomaly ? '🚨 Warning' : '✅ Normal'}
          </div>
          <div className="kpi-footer">
            <span className={`kpi-trend-pill ${anomaly && anomaly.isAnomaly ? 'down' : 'up'}`}>
              Z-Score: {anomaly ? formatNum(anomaly.z, 2) : '0.00'}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive usage summary stays on the dashboard for quick reporting. */}
      <UsageReportChart height={320} />

      {/* Grid Layout */}
      <div className="section-grid">
        <div className="main-col">
          {/* Realtime Power Curve */}
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-area">
                <span className="panel-icon">📊</span>
                <div>
                  <h3 className="panel-title">Real-Time Power Demand Curve</h3>
                  <div className="panel-subtitle">Streaming telemetry from connected IoT nodes</div>
                </div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setPage('monitoring')}>
                Full Stream →
              </button>
            </div>
            {telemetryStatus === 'ready'
              ? <PowerChart data={list.slice(-40)} height={250} />
              : <TelemetryDataState status={telemetryStatus} height={250} label="power-demand graph" />}
          </div>

          {/* Recent Readings Table */}
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-area">
                <span className="panel-icon">📋</span>
                <div>
                  <h3 className="panel-title">Recent Telemetry Logs</h3>
                  <div className="panel-subtitle">Latest readings ingested into system</div>
                </div>
              </div>
            </div>
            <div className="dashboard-telemetry-grid">
              <div className="table-responsive">
                <table className="custom-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Device ID</th>
                    <th>Voltage</th>
                    <th>Current</th>
                    <th>Power (W)</th>
                  </tr>
                </thead>
                <tbody>
                  {list.length ? (
                    [...list].reverse().slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        <td>{formatTime(r.recorded_at)}</td>
                        <td style={{ fontWeight: 600, color: 'var(--brand-primary-light)' }}>{r.device_id || 'esp-01'}</td>
                        <td>{formatNum(r.voltage, 1)} V</td>
                        <td>{formatNum(r.current, 2)} A</td>
                        <td style={{ fontWeight: 700, color: 'var(--text-title)' }}>{formatNum(r.power_watts, 1)} W</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8' }}>No readings available</td></tr>
                  )}
                </tbody>
                </table>
              </div>
              <div className="telemetry-pie-panel">
                <div className="telemetry-pie-title">⚡ Live Power Share</div>
                <div className="telemetry-pie-subtitle">Average load by connected device</div>
                {telemetryStatus === 'ready' && telemetryPieData.length
                  ? <PieChart data={telemetryPieData} size={190} thickness={30} centerLabel={formatNum(totalAverageWatts, 0)} centerSublabel="avg watts" />
                  : <TelemetryDataState status={telemetryStatus} height={190} label="power-share chart" />}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="side-col">
          {/* Peak Hours Card */}
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-area">
                <span className="panel-icon">🕐</span>
                <div>
                  <h3 className="panel-title">Predicted Peak Demand</h3>
                  <div className="panel-subtitle">High load forecast window</div>
                </div>
              </div>
            </div>
            {peakHours && peakHours.peak_hours && peakHours.peak_hours.length ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {peakHours.peak_hours.map((h, i) => (
                  <span key={i} style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--amber-bg)',
                    color: 'var(--amber-main)',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    border: '1px solid var(--amber-border)'
                  }}>
                    {h}:00 - {h + 1}:00
                  </span>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Calculating peak demand baseline...</div>
            )}
          </div>

          {/* AI Recommendation Snippet */}
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-area">
                <span className="panel-icon">💡</span>
                <div>
                  <h3 className="panel-title">AI Action Recommendations</h3>
                  <div className="panel-subtitle">Optimization suggestions</div>
                </div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setPage('recommendations')}>View All</button>
            </div>
            {recs.length ? (
              recs.slice(0, 2).map((r, i) => (
                <div className="rec-box" key={i}>
                  <div className={`rec-icon-wrapper ${r.level}`}>
                    {r.level === 'warning' ? '⚠️' : r.level === 'high' ? '🚨' : '💡'}
                  </div>
                  <div className="rec-content-area">
                    <h4>{r.level === 'high' ? 'High Load Alert' : 'Optimization Tip'}</h4>
                    <p>{r.text}</p>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No high priority recommendations right now.</div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
