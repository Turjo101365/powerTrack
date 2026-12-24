import { useState } from 'react'
import { formatNum } from '../lib/format'
import { UsageReportChart } from '../charts/UsageReportChart'
import { MonthlyReport } from '../components/MonthlyReport'
import { SensorDatalogReport } from '../components/SensorDatalogReport'

/* ===== 6. COST & TARIFF REPORTS PAGE ===== */
export function ReportsPage({ bill, pred }) {
  const [tariffRate, setTariffRate] = useState(0.12)
  const dailyKwh = pred ? Number(pred.predicted_kwh || 0) : 0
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

      <MonthlyReport tariff={tariffRate} />
    </div>
  )
}
