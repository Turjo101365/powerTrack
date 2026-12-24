import { useState } from 'react'
import { API } from '../lib/api'
import { usePolling } from '../lib/usePolling'
import { formatNum } from '../lib/format'
import { MonthlyChart } from '../charts/MonthlyChart'
import { TelemetryDataState } from './TelemetryDataState'

const monthKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
const shiftMonth = (month, by) => { const [y, m] = month.split('-').map(Number); return monthKey(new Date(y, m - 1 + by, 1)) }
const monthName = month => new Date(`${month}-01T12:00:00`).toLocaleDateString([], { month: 'long', year: 'numeric' })

/* ===== What a month really used: total, days and devices ===== */
export function MonthlyReport({ tariff }) {
  const [month, setMonth] = useState(() => monthKey(new Date()))
  const { data: report, status } = usePolling(`/reports/monthly?month=${month}`, 60000)
  const busiest = report?.days.reduce((max, d) => (d.kwh > max.kwh ? d : max), report.days[0])

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-area">
          <span className="panel-icon">🧾</span>
          <div>
            <h3 className="panel-title">Monthly Bill Report</h3>
            <div className="panel-subtitle">Measured energy, priced with the tariff above</div>
          </div>
        </div>
        <div className="month-controls">
          <button className="btn btn-secondary btn-sm" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
          <strong aria-live="polite">{monthName(month)}</strong>
          <button className="btn btn-secondary btn-sm" aria-label="Next month" disabled={month >= monthKey(new Date())} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
          <a className="btn btn-secondary btn-sm" href={`${API}/reports/monthly?month=${month}&tariff=${tariff}&format=csv`} download>📥 CSV</a>
        </div>
      </div>

      {!report?.total_kwh ? <TelemetryDataState status={report ? 'empty' : status} height={200} label="monthly report" /> : (
        <>
          <dl className="month-totals">
            <div><dt>Energy</dt><dd>{formatNum(report.total_kwh, 1)} kWh</dd></div>
            <div><dt>Cost</dt><dd>${formatNum(report.total_kwh * tariff, 2)}</dd></div>
            <div><dt>Busiest Day</dt><dd>{Number(busiest.day.slice(-2))} · {formatNum(busiest.kwh, 1)} kWh</dd></div>
          </dl>
          <MonthlyChart days={report.days} tariff={tariff} />
          <div className="table-responsive">
            <table className="custom-table">
              <thead><tr><th>Device</th><th>Energy</th><th>Share</th><th>Cost</th></tr></thead>
              <tbody>
                {report.devices.map(d => (
                  <tr key={d.device_id}>
                    <td><div className="device-name">{d.label || d.device_id}</div>{d.label && <div className="device-id">{d.device_id}</div>}</td>
                    <td>{formatNum(d.kwh, 2)} kWh</td>
                    <td>{formatNum(d.share * 100, 0)}%</td>
                    <td>${formatNum(d.kwh * tariff, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
