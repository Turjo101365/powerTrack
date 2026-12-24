import { useEffect, useState, useCallback, useRef } from 'react'
import { formatTime, formatNum } from '../lib/format'
import { API } from '../lib/api'
import { useContainerWidth } from './chartGeometry'
import { TelemetryDataState } from '../components/TelemetryDataState'
import { dateKey, hourOf, estimateKwh } from '../lib/energy'

export const USAGE_RANGE_CONFIG = {
  today: { label: 'Present Day', days: 1, buckets: 'hour' },
  '7d': { label: 'Previous 7 Days', days: 7, buckets: 'day' },
  '15d': { label: 'Previous 15 Days', days: 15, buckets: 'day' },
  '30d': { label: 'Previous 30 Days', days: 30, buckets: 'day' }
}

/* ===== SVG Electricity Usage Report Chart (Present Day / 7 / 15 / 30 Days) ===== */
export function UsageReportChart({ height = 320 }) {
  const containerRef = useRef(null)
  const width = useContainerWidth(containerRef, 800)
  const [range, setRange] = useState('today')
  const [rawData, setRawData] = useState([])
  const [dataStatus, setDataStatus] = useState('loading')
  const [loading, setLoading] = useState(false)
  const [lastFetched, setLastFetched] = useState(null)
  const [hoveredBar, setHoveredBar] = useState(null)

  const cfg = USAGE_RANGE_CONFIG[range]

  const loadRange = useCallback(() => {
    setLoading(true)
    const end = new Date()
    const start = new Date(end)
    start.setDate(start.getDate() - (cfg.days - 1))
    start.setHours(0, 0, 0, 0)
    fetch(`${API}/readings/range?start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`)
      .then(async r => {
        if (!r.ok) throw new Error('Usage report request failed')
        const data = await r.json()
        if (!Array.isArray(data)) throw new Error('Invalid usage report response')
        return data
      })
      .then(data => {
        setRawData(data)
        setDataStatus(data.length ? 'ready' : 'empty')
        setLastFetched(new Date())
      })
      .catch(() => {
        setRawData([])
        setDataStatus('unavailable')
      })
      .finally(() => setLoading(false))
  }, [cfg.days])

  useEffect(() => {
    loadRange()
    const timer = setInterval(loadRange, 30000)
    return () => clearInterval(timer)
  }, [loadRange])

  const now = new Date()
  const cutoff = new Date(now)
  cutoff.setDate(cutoff.getDate() - (cfg.days - 1))
  cutoff.setHours(0, 0, 0, 0)
  const inRange = rawData.filter(r => new Date(r.recorded_at) >= cutoff)

  let bars = []
  if (cfg.buckets === 'hour') {
    const todayKey = dateKey(now)
    const todays = inRange.filter(r => dateKey(r.recorded_at) === todayKey)
    for (let h = 0; h < 24; h++) {
      const hourReadings = todays.filter(r => hourOf(r.recorded_at) === h)
      bars.push({
        label: `${String(h).padStart(2, '0')}:00`,
        kwh: estimateKwh(hourReadings),
        count: hourReadings.length,
        isCurrent: h === now.getHours()
      })
    }
  } else {
    const dayMap = {}
    inRange.forEach(r => {
      const key = dateKey(r.recorded_at)
      if (!dayMap[key]) dayMap[key] = []
      dayMap[key].push(r)
    })
    for (let i = cfg.days - 1; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const key = dateKey(d)
      const readings = dayMap[key] || []
      bars.push({
        label: d.toLocaleDateString([], { month: 'short', day: 'numeric' }),
        kwh: estimateKwh(readings),
        count: readings.length,
        isCurrent: i === 0
      })
    }
  }

  const totalKwh = bars.reduce((a, b) => a + b.kwh, 0)
  const avgKwh = bars.length ? totalKwh / bars.length : 0
  const peakBar = bars.reduce((max, b) => (!max || b.kwh > max.kwh ? b : max), null)

  const w = width
  const h = height
  const padTop = 26
  const padBot = 42
  const padLeft = 60
  const padRight = 24
  const chartW = Math.max(10, w - padLeft - padRight)
  const chartH = Math.max(10, h - padTop - padBot)
  const maxKwh = Math.max(...bars.map(b => b.kwh), 0.1) * 1.25

  const totalSlots = bars.length || 1
  const slotWidth = chartW / totalSlots
  const barGap = Math.max(2, Math.min(8, slotWidth * 0.25))
  const barW = Math.max(2, slotWidth - barGap)

  const labelStride = Math.max(1, Math.ceil(bars.length / Math.min(12, Math.floor(chartW / 65))))

  return (
    <div className="panel-card" ref={containerRef}>
      <div className="panel-header">
        <div className="panel-title-area">
          <span className="panel-icon">📈</span>
          <div>
            <h3 className="panel-title">Electricity Usage Report</h3>
            <div className="panel-subtitle">Real-time consumption tracking &amp; historical breakdown</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className={`nav-badge ${loading ? 'amber' : 'green'}`}>{loading ? '● Syncing' : '● Live'}</span>
          <button className="btn btn-secondary btn-sm" onClick={loadRange}>🔄 Refresh</button>
        </div>
      </div>

      <div className="segmented-control" style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        {Object.entries(USAGE_RANGE_CONFIG).map(([key, c]) => (
          <button key={key} className={`segmented-btn ${range === key ? 'active' : ''}`} onClick={() => setRange(key)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="usage-stat-grid">
        <div style={{ padding: 16, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>TOTAL USAGE</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-title)' }}>{formatNum(totalKwh, 2)} kWh</div>
        </div>
        <div style={{ padding: 16, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>{cfg.buckets === 'hour' ? 'AVG PER HOUR' : 'AVG PER DAY'}</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-title)' }}>{formatNum(avgKwh, 2)} kWh</div>
        </div>
        <div style={{ padding: 16, background: 'var(--amber-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--amber-border)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--amber-main)', fontWeight: 700 }}>PEAK {cfg.buckets === 'hour' ? 'HOUR' : 'DAY'}</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--amber-main)' }}>{peakBar && peakBar.kwh > 0 ? `${peakBar.label} · ${formatNum(peakBar.kwh, 2)} kWh` : '—'}</div>
        </div>
      </div>

      <div style={{ width: '100%', height, position: 'relative' }}>
        {dataStatus !== 'ready' || !bars.some(b => b.count > 0) ? (
          <TelemetryDataState status={dataStatus === 'ready' ? 'empty' : dataStatus} height={height} label="usage report graph" />
        ) : (
          <svg width={w} height={h} style={{ display: 'block', overflow: 'visible' }}>
            <defs>
              <linearGradient id="usageBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
              <linearGradient id="usageBarGradCurrent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="usageBarGradPeak" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
            </defs>

            {/* Grid lines */}
            {Array.from({ length: 5 }, (_, i) => (maxKwh * i) / 4).map((gv, i) => {
              const y = padTop + chartH - (gv / maxKwh) * chartH
              return (
                <g key={i}>
                  <line x1={padLeft} y1={y} x2={w - padRight} y2={y} stroke="#e2e8f0" strokeWidth="1" strokeDasharray={i === 0 ? 'none' : '3 4'} />
                  <text x={padLeft - 10} y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily="Inter, system-ui, sans-serif" fontWeight="600">
                    {gv.toFixed(2)}
                  </text>
                </g>
              )
            })}

            {/* Bars */}
            {bars.map((b, i) => {
              const x = padLeft + i * slotWidth + barGap / 2
              const barH = maxKwh > 0 ? (b.kwh / maxKwh) * chartH : 0
              const y = padTop + chartH - barH
              const isHovered = hoveredBar === b
              const isPeak = peakBar && peakBar.kwh > 0 && b === peakBar
              const fillGrad = b.isCurrent ? 'url(#usageBarGradCurrent)' : isPeak ? 'url(#usageBarGradPeak)' : 'url(#usageBarGrad)'

              return (
                <g
                  key={i}
                  onMouseEnter={() => setHoveredBar(b)}
                  onMouseLeave={() => setHoveredBar(null)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={x}
                    y={y}
                    width={Math.max(barW, 2)}
                    height={Math.max(barH, 2)}
                    rx="4"
                    fill={fillGrad}
                    opacity={isHovered ? 1 : 0.9}
                    stroke={isHovered ? '#1e293b' : 'none'}
                    strokeWidth={isHovered ? 1.5 : 0}
                    style={{ transition: 'opacity 0.15s ease' }}
                  />
                  {isPeak && (
                    <text x={x + barW / 2} y={y - 6} textAnchor="middle" fill="#d97706" fontSize="10" fontWeight="800">
                      ★
                    </text>
                  )}
                </g>
              )
            })}

            {/* X-axis labels */}
            {bars.filter((_, i) => i % labelStride === 0).map((b) => {
              const origIdx = bars.indexOf(b)
              const x = padLeft + origIdx * slotWidth + slotWidth / 2
              return (
                <text key={origIdx} x={x} y={h - 12} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="Inter, system-ui, sans-serif" fontWeight="500">
                  {b.label}
                </text>
              )
            })}
          </svg>
        )}

        {/* Hover Tooltip */}
        {hoveredBar && (
          <div className="chart-floating-tooltip" style={{ right: 20, top: 10 }}>
            <div className="tooltip-title">📅 {hoveredBar.label}</div>
            <div className="tooltip-row">
              <span>Energy:</span>
              <strong className="tooltip-power">{formatNum(hoveredBar.kwh, 3)} kWh</strong>
            </div>
            <div className="tooltip-sub">Samples: {hoveredBar.count}</div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'right' }}>
        {lastFetched ? `Last synced ${formatTime(lastFetched)}` : ''}
      </div>
    </div>
  )
}
