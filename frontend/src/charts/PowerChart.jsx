import { useState, useRef } from 'react'
import { formatTime, formatNum } from '../lib/format'
import { useContainerWidth, getSmoothPath } from './chartGeometry'

/* ===== SVG Power Chart Component ===== */
export function PowerChart({ data = [], height = 260 }) {
  const containerRef = useRef(null)
  const width = useContainerWidth(containerRef, 800)
  const [hoverIndex, setHoverIndex] = useState(null)

  if (!data.length) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '0.9rem' }}>
        📊 Gathering live power telemetry...
      </div>
    )
  }

  const vals = data.map(d => Number(d.power_watts || 0))
  const maxRaw = Math.max(...vals, 10)
  const minRaw = Math.min(...vals, 0)
  const padVal = (maxRaw - minRaw) * 0.15 || 50
  const maxVal = Math.ceil((maxRaw + padVal) / 50) * 50
  const minVal = Math.max(0, Math.floor((minRaw - padVal) / 50) * 50)
  const range = maxVal - minVal || 1

  const w = width
  const h = height
  const padTop = 24
  const padBot = 36
  const padLeft = 60
  const padRight = 24
  const chartW = Math.max(10, w - padLeft - padRight)
  const chartH = Math.max(10, h - padTop - padBot)

  const points = data.map((d, i) => {
    const v = Number(d.power_watts || 0)
    const x = padLeft + (i / Math.max(data.length - 1, 1)) * chartW
    const y = padTop + chartH - ((v - minVal) / range) * chartH
    return { x, y, v, data: d, index: i }
  })

  const smoothLine = getSmoothPath(points)
  const areaPath = points.length > 1
    ? `${smoothLine} L ${points[points.length - 1].x.toFixed(1)},${(padTop + chartH).toFixed(1)} L ${points[0].x.toFixed(1)},${(padTop + chartH).toFixed(1)} Z`
    : ''

  const gridCount = 4
  const gridVals = Array.from({ length: gridCount + 1 }, (_, i) => minVal + (range * i) / gridCount)

  // Metrics summary
  const latestVal = vals[vals.length - 1]
  const avgVal = vals.reduce((a, b) => a + b, 0) / (vals.length || 1)
  const peakVal = Math.max(...vals)

  // Hovered item
  const activePoint = hoverIndex != null && points[hoverIndex] ? points[hoverIndex] : null

  const handleMouseMove = (e) => {
    if (!containerRef.current || points.length < 2) return
    const rect = containerRef.current.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    if (mouseX < padLeft - 10 || mouseX > w - padRight + 10) {
      setHoverIndex(null)
      return
    }
    const ratio = Math.max(0, Math.min(1, (mouseX - padLeft) / chartW))
    const nearestIdx = Math.round(ratio * (points.length - 1))
    setHoverIndex(nearestIdx)
  }

  const handleMouseLeave = () => setHoverIndex(null)

  // Smart X-axis label spacing
  const maxLabels = Math.min(6, Math.max(2, Math.floor(chartW / 110)))
  const labelStep = Math.max(1, Math.floor((points.length - 1) / (maxLabels - 1)))
  const labelIndices = []
  for (let i = 0; i < points.length; i += labelStep) {
    labelIndices.push(i)
  }
  if (labelIndices[labelIndices.length - 1] !== points.length - 1) {
    labelIndices.push(points.length - 1)
  }

  return (
    <div
      ref={containerRef}
      className="modern-chart-wrapper"
      style={{ width: '100%', height, position: 'relative', userSelect: 'none' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Quick stats overlay */}
      <div className="chart-stat-overlay">
        <div className="chart-stat-item">
          <span className="chart-stat-label">LIVE</span>
          <span className="chart-stat-value live">{latestVal.toFixed(1)} W</span>
        </div>
        <div className="chart-stat-item">
          <span className="chart-stat-label">AVG</span>
          <span className="chart-stat-value">{avgVal.toFixed(1)} W</span>
        </div>
        <div className="chart-stat-item">
          <span className="chart-stat-label">PEAK</span>
          <span className="chart-stat-value peak">{peakVal.toFixed(1)} W</span>
        </div>
      </div>

      <svg width={w} height={h} style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          <linearGradient id="powerAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
            <stop offset="60%" stopColor="#6366f1" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="powerLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="50%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
          <filter id="nodeGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#3b82f6" floodOpacity="0.6" />
          </filter>
        </defs>

        {/* Horizontal Grid lines and Y labels */}
        {gridVals.map((gv, i) => {
          const y = padTop + chartH - ((gv - minVal) / range) * chartH
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={w - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray={i === 0 ? 'none' : '3 4'}
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fill="#94a3b8"
                fontSize="11"
                fontFamily="Inter, system-ui, sans-serif"
                fontWeight="600"
              >
                {Math.round(gv)} W
              </text>
            </g>
          )
        })}

        {/* Area fill */}
        {areaPath && <path d={areaPath} fill="url(#powerAreaGrad)" />}

        {/* Smooth spline curve line */}
        {smoothLine && (
          <path
            d={smoothLine}
            fill="none"
            stroke="url(#powerLineGrad)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* X-axis time labels */}
        {labelIndices.map((idx) => {
          const p = points[idx]
          if (!p) return null
          return (
            <text
              key={idx}
              x={p.x}
              y={h - 12}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="11"
              fontFamily="Inter, system-ui, sans-serif"
              fontWeight="500"
            >
              {formatTime(p.data.recorded_at)}
            </text>
          )
        })}

        {/* Active hover crosshair and point */}
        {activePoint && (
          <g>
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={padTop + chartH}
              stroke="#64748b"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.8"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="7"
              fill="#ffffff"
              stroke="#4f46e5"
              strokeWidth="3"
              filter="url(#nodeGlow)"
            />
          </g>
        )}

        {/* Live point pulse at end of curve */}
        {!activePoint && points.length > 0 && (
          <g>
            <circle
              cx={points[points.length - 1].x}
              cy={points[points.length - 1].y}
              r="10"
              fill="rgba(59, 130, 246, 0.25)"
            >
              <animate attributeName="r" values="5;12;5" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0.2;0.8" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle
              cx={points[points.length - 1].x}
              cy={points[points.length - 1].y}
              r="4.5"
              fill="#3b82f6"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      {/* Floating Hover Tooltip */}
      {activePoint && (
        <div
          className="chart-floating-tooltip"
          style={{
            left: Math.min(Math.max(activePoint.x - 70, 10), w - 160),
            top: Math.max(10, activePoint.y - 65)
          }}
        >
          <div className="tooltip-title">⏱ {formatTime(activePoint.data.recorded_at)}</div>
          <div className="tooltip-row">
            <span>Power:</span>
            <strong className="tooltip-power">{formatNum(activePoint.v, 1)} W</strong>
          </div>
          {activePoint.data.voltage != null && (
            <div className="tooltip-sub">
              {formatNum(activePoint.data.voltage, 1)}V · {formatNum(activePoint.data.current, 2)}A
            </div>
          )}
        </div>
      )}
    </div>
  )
}
