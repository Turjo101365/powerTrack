import { useState } from 'react'
import { formatNum } from '../lib/format'
import { ZScoreChart } from '../charts/ZScoreChart'

/* ===== 3. AI PREDICTIONS & ANALYTICS PAGE ===== */
export function PredictionsPage({ pred, peakHours, anomaly, bill, list: allReadings = [] }) {
  // Mean and z-score only make sense for one device: the one that sent the last reading
  const device = allReadings.at(-1)?.device_id
  const list = allReadings.filter(r => r.device_id === device)

  const [solarCapacity, setSolarCapacity] = useState(3) // kW
  const [batterySize, setBatterySize] = useState(5) // kWh

  const dailyKwh = pred ? Number(pred.predicted_kwh || 0) : 0
  const solarGenKwh = solarCapacity * 4.2 // approx 4.2 peak sun hours
  const netKwh = Math.max(0, dailyKwh - solarGenKwh)
  const monthlySavings = (solarGenKwh * 30 * 0.12).toFixed(2)

  // Compute live Z-score metrics
  const powers = list.map(d => Number(d.power_watts || 0))
  const meanVal = powers.length ? powers.reduce((a, b) => a + b, 0) / powers.length : 0
  const variance = powers.length > 1
    ? powers.reduce((acc, val) => acc + Math.pow(val - meanVal, 2), 0) / (powers.length - 1)
    : 0
  const stddevVal = Math.sqrt(variance)
  const latestPower = powers.length ? powers[powers.length - 1] : 0
  const latestZ = stddevVal > 0 ? (latestPower - meanVal) / stddevVal : 0

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header"><span className="kpi-title">24h Forecast Consumption</span><div className="kpi-icon-badge indigo">🧠</div></div>
          <div className="kpi-value">{formatNum(dailyKwh, 2)} <span className="kpi-unit">kWh</span></div>
          <div className="kpi-footer"><span className="kpi-trend-pill neutral">Estimate</span><span>Recent average load × 24 h</span></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header"><span className="kpi-title">Baseline Mean Load (μ)</span><div className="kpi-icon-badge blue">📊</div></div>
          <div className="kpi-value">{formatNum(meanVal, 1)} <span className="kpi-unit">W</span></div>
          <div className="kpi-footer"><span className="kpi-trend-pill neutral">σ = ±{formatNum(stddevVal, 1)}W</span><span>Sample N={list.length}</span></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header"><span className="kpi-title">Current Z-Score</span><div className="kpi-icon-badge amber">⚡</div></div>
          <div className="kpi-value">{latestZ >= 0 ? `+${formatNum(latestZ, 2)}` : formatNum(latestZ, 2)} <span className="kpi-unit">σ</span></div>
          <div className="kpi-footer"><span className={`kpi-trend-pill ${Math.abs(latestZ) >= 3 ? 'down' : 'up'}`}>{Math.abs(latestZ) >= 3 ? 'Anomaly' : 'Within Normal'}</span><span>Gaussian Limit</span></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header"><span className="kpi-title">CO₂ Footprint (Est.)</span><div className="kpi-icon-badge emerald">🌱</div></div>
          <div className="kpi-value">{(dailyKwh * 0.82).toFixed(1)} <span className="kpi-unit">kg CO₂</span></div>
          <div className="kpi-footer"><span className="kpi-trend-pill neutral">Per day</span><span>0.82 kg CO₂ per kWh</span></div>
        </div>
      </div>

      {/* Main Z-Score Anomaly Chart Panel */}
      <div className="panel-card" style={{ marginBottom: 24 }}>
        <div className="panel-header">
          <div className="panel-title-area">
            <span className="panel-icon">🛡️</span>
            <div>
              <h3 className="panel-title">Z-Score Statistical Anomaly & Outlier Detection</h3>
              <div className="panel-subtitle">{device ? `Readings of ${device}: ` : ''}detects high-draw surges & safety hazards</div>
            </div>
          </div>
        </div>
        <ZScoreChart data={list} height={320} initialThreshold={3.0} />
      </div>

      <div className="section-grid">
        <div className="main-col">
          {/* Anomaly Risk Status Banner */}
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-area">
                <span className="panel-icon">⚙️</span>
                <div>
                  <h3 className="panel-title">Statistical Assessment Summary</h3>
                  <div className="panel-subtitle">Gaussian distribution Z-test results on latest telemetry stream</div>
                </div>
              </div>
            </div>
            <div style={{
              padding: 22,
              borderRadius: 'var(--radius-md)',
              background: Math.abs(latestZ) >= 3 ? 'var(--rose-bg)' : Math.abs(latestZ) >= 2 ? 'var(--amber-bg)' : 'var(--emerald-bg)',
              border: `1px solid ${Math.abs(latestZ) >= 3 ? 'var(--rose-border)' : Math.abs(latestZ) >= 2 ? 'var(--amber-border)' : 'var(--emerald-border)'}`,
              display: 'flex',
              alignItems: 'center',
              gap: 20
            }}>
              <div style={{ fontSize: '2.5rem' }}>{Math.abs(latestZ) >= 3 ? '🚨' : Math.abs(latestZ) >= 2 ? '⚠️' : '🛡️'}</div>
              <div>
                <h4 style={{ color: Math.abs(latestZ) >= 3 ? 'var(--rose-main)' : Math.abs(latestZ) >= 2 ? 'var(--amber-main)' : 'var(--emerald-main)', fontSize: '1.08rem' }}>
                  {Math.abs(latestZ) >= 3
                    ? 'Critical Statistical Anomaly Detected'
                    : Math.abs(latestZ) >= 2
                    ? 'Elevated Load Deviation (Warning)'
                    : 'System Operating Within Normal Statistical Baseline'}
                </h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-body)', marginTop: 4 }}>
                  {Math.abs(latestZ) >= 3
                    ? `Current reading (${latestPower}W) deviates by ${formatNum(Math.abs(latestZ), 2)}σ standard deviations from normal mean (${formatNum(meanVal, 1)}W). This exceeds the 3.0σ threshold (probability < 0.3%). Possible heavy appliance surge or short-circuit risk.`
                    : Math.abs(latestZ) >= 2
                    ? `Current load (${latestPower}W) is moderately elevated at Z = ${formatNum(latestZ, 2)}σ. Approaching peak operating capacity.`
                    : `Active power draw (${latestPower}W) is safely clustered around baseline mean (${formatNum(meanVal, 1)} ± ${formatNum(stddevVal, 1)}W). Z-Score = ${formatNum(latestZ, 2)}σ.`}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Solar Simulator */}
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-area">
                <span className="panel-icon">☀️</span>
                <div>
                  <h3 className="panel-title">Solar & Battery "What-If" Simulator</h3>
                  <div className="panel-subtitle">Simulate microgrid additions to reduce grid reliance</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 20 }}>
              <div>
                <label className="form-label">Solar Panel Array Capacity: {solarCapacity} kW</label>
                <input type="range" min="1" max="10" value={solarCapacity} onChange={e => setSolarCapacity(Number(e.target.value))} className="custom-slider" />
              </div>
              <div>
                <label className="form-label">Battery Storage Capacity: {batterySize} kWh</label>
                <input type="range" min="2" max="20" value={batterySize} onChange={e => setBatterySize(Number(e.target.value))} className="custom-slider" />
              </div>
            </div>

            <div style={{ padding: 18, background: 'var(--bg-accent-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Projected Monthly Grid Savings</div>
                <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--brand-primary)' }}>${monthlySavings} / mo</div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Net Grid Consumption</div>
                <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-title)' }}>{formatNum(netKwh, 1)} kWh / day</div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="side-col">
          {/* Z-Score Reference Card */}
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-area">
                <span className="panel-icon">📐</span>
                <div>
                  <h3 className="panel-title">Z-Score Distribution Model</h3>
                  <div className="panel-subtitle">Statistical confidence levels</div>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ padding: '10px 14px', background: 'var(--emerald-bg)', border: '1px solid var(--emerald-border)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700, color: 'var(--emerald-main)', fontSize: '0.82rem' }}>|Z| &lt; 1.0σ (68.2%)</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Normal Core</span>
              </div>
              <div style={{ padding: '10px 14px', background: 'var(--bg-accent-subtle)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700, color: 'var(--brand-primary)', fontSize: '0.82rem' }}>|Z| &lt; 2.0σ (95.4%)</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Acceptable Band</span>
              </div>
              <div style={{ padding: '10px 14px', background: 'var(--amber-bg)', border: '1px solid var(--amber-border)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700, color: 'var(--amber-main)', fontSize: '0.82rem' }}>2.0σ ≤ |Z| &lt; 3.0σ</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Warning (4.3%)</span>
              </div>
              <div style={{ padding: '10px 14px', background: 'var(--rose-bg)', border: '1px solid var(--rose-border)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700, color: 'var(--rose-main)', fontSize: '0.82rem' }}>|Z| ≥ 3.0σ (&lt; 0.3%)</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Critical Outlier</span>
              </div>
            </div>
          </div>

          {/* Peak Demand Card */}
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-area">
                <span className="panel-icon">🕐</span>
                <div>
                  <h3 className="panel-title">Peak Demand Window</h3>
                  <div className="panel-subtitle">Expected peak electricity rate hours</div>
                </div>
              </div>
            </div>
            {peakHours && peakHours.peak_hours && peakHours.peak_hours.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {peakHours.peak_hours.map((h, i) => (
                  <div key={i} style={{ padding: '12px 16px', background: 'var(--amber-bg)', border: '1px solid var(--amber-border)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, color: 'var(--amber-main)' }}>Hour {h}:00 - {h + 1}:00</span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Avg Load: {formatNum(peakHours.maxAvg, 1)}W</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No peak window calculated yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
