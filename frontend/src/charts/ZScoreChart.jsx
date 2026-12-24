import { useState, useRef } from 'react'
import { formatTime } from '../lib/format'
import { useContainerWidth, getSmoothPath } from './chartGeometry'

/* ===== SVG Z-Score Anomaly & Statistical Distribution Chart ===== */
export function ZScoreChart({ data = [], height = 320, initialThreshold = 3.0 }) {
  const containerRef = useRef(null)
  const width = useContainerWidth(containerRef, 800)
  const [threshold, setThreshold] = useState(initialThreshold)
  const [hoverIndex, setHoverIndex] = useState(null)

  if (!data.length) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '0.9rem' }}>
        🛡️ Gathering telemetry data for Z-Score statistical analysis...
      </div>
    )
  }

  // Calculate sample mean and standard deviation
  const powers = data.map(d => Number(d.power_watts || 0))
  const meanVal = powers.reduce((a, b) => a + b, 0) / (powers.length || 1)
  const variance = powers.length > 1
    ? powers.reduce((acc, val) => acc + Math.pow(val - meanVal, 2), 0) / (powers.length - 1)
    : 0
  const stddevVal = Math.sqrt(variance)

  // Compute Z-scores: Z = (x - mean) / stddev
  const pointsData = data.map((d, i) => {
    const val = Number(d.power_watts || 0)
    const rawZ = stddevVal > 0 ? (val - meanVal) / stddevVal : 0
    const absZ = Math.abs(rawZ)
    const isAnomaly = absZ >= threshold
    const isWarning = !isAnomaly && absZ >= 2.0
    return {
      index: i,
      recorded_at: d.recorded_at,
      device_id: d.device_id || 'esp-pzem-01',
      power: val,
      voltage: d.voltage,
      current: d.current,
      z: rawZ,
      absZ,
      isAnomaly,
      isWarning
    }
  })

  const anomalyCount = pointsData.filter(p => p.isAnomaly).length
  const warningCount = pointsData.filter(p => p.isWarning).length
  const latestPoint = pointsData[pointsData.length - 1]

  const maxZ = Math.max(3.6, threshold * 1.15, ...pointsData.map(p => Math.abs(p.z) * 1.1))
  const yMin = -maxZ
  const yMax = maxZ
  const yRange = yMax - yMin || 1

  const w = width
  const h = height
  const padTop = 28
  const padBot = 38
  const padLeft = 60
  const padRight = 24
  const chartW = Math.max(10, w - padLeft - padRight)
  const chartH = Math.max(10, h - padTop - padBot)

  const getY = (zVal) => padTop + chartH - ((zVal - yMin) / yRange) * chartH
  const getX = (idx) => padLeft + (idx / Math.max(pointsData.length - 1, 1)) * chartW

  const svgPoints = pointsData.map(p => ({
    ...p,
    x: getX(p.index),
    y: getY(p.z)
  }))

  const smoothLine = getSmoothPath(svgPoints)

  const yZero = getY(0)
  const yUpperAnomaly = getY(threshold)
  const yLowerAnomaly = getY(-threshold)
  const yUpperWarning = getY(2.0)
  const yLowerWarning = getY(-2.0)

  const activePoint = hoverIndex != null && svgPoints[hoverIndex] ? svgPoints[hoverIndex] : null

  const handleMouseMove = (e) => {
    if (!containerRef.current || svgPoints.length < 2) return
    const rect = containerRef.current.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    if (mouseX < padLeft - 10 || mouseX > w - padRight + 10) {
      setHoverIndex(null)
      return
    }
    const ratio = Math.max(0, Math.min(1, (mouseX - padLeft) / chartW))
    const nearestIdx = Math.round(ratio * (svgPoints.length - 1))
    setHoverIndex(nearestIdx)
  }

  const handleMouseLeave = () => setHoverIndex(null)

  // Smart X-axis label spacing
  const maxLabels = Math.min(6, Math.max(2, Math.floor(chartW / 110)))
  const labelStep = Math.max(1, Math.floor((svgPoints.length - 1) / (maxLabels - 1)))
  const labelIndices = []
  for (let i = 0; i < svgPoints.length; i += labelStep) {
    labelIndices.push(i)
  }
  if (labelIndices[labelIndices.length - 1] !== svgPoints.length - 1) {
    labelIndices.push(svgPoints.length - 1)
  }

  return (
    <div className="zscore-chart-container" ref={containerRef}>
      {/* Control & Stat Badges Header */}
      <div className="zscore-toolbar">
        <div className="zscore-stats-strip">
          <div className={`zscore-stat-chip ${latestPoint.isAnomaly ? 'alert' : latestPoint.isWarning ? 'warning' : 'normal'}`}>
            <span>Latest Z-Score:</span>
            <span className="val">{latestPoint.z >= 0 ? `+${latestPoint.z.toFixed(2)}` : latestPoint.z.toFixed(2)}σ</span>
          </div>
          <div className="zscore-stat-chip">
            <span>Mean (μ):</span>
            <span className="val">{meanVal.toFixed(1)} W</span>
          </div>
          <div className="zscore-stat-chip">
            <span>Std Dev (σ):</span>
            <span className="val">±{stddevVal.toFixed(1)} W</span>
          </div>
          <div className={`zscore-stat-chip ${anomalyCount > 0 ? 'alert' : 'normal'}`}>
            <span>Outliers (&gt;{threshold}σ):</span>
            <span className="val">{anomalyCount}</span>
          </div>
        </div>

        <div className="zscore-controls-group">
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Threshold:</span>
          <div className="segmented-control">
            <button className={`segmented-btn ${threshold === 2.0 ? 'active' : ''}`} onClick={() => setThreshold(2.0)}>
              2.0σ (95.4%)
            </button>
            <button className={`segmented-btn ${threshold === 2.5 ? 'active' : ''}`} onClick={() => setThreshold(2.5)}>
              2.5σ (98.8%)
            </button>
            <button className={`segmented-btn ${threshold === 3.0 ? 'active' : ''}`} onClick={() => setThreshold(3.0)}>
              3.0σ (99.7%)
            </button>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div
        style={{ width: '100%', height, position: 'relative', userSelect: 'none' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <svg width={w} height={h} style={{ display: 'block', overflow: 'visible' }}>
          <defs>
            <filter id="anomalyGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#ef4444" floodOpacity="0.8" />
            </filter>
          </defs>

          {/* Anomaly Upper Band */}
          <rect x={padLeft} y={padTop} width={chartW} height={Math.max(0, yUpperAnomaly - padTop)} fill="rgba(239, 68, 68, 0.08)" />
          {/* Anomaly Lower Band */}
          <rect x={padLeft} y={yLowerAnomaly} width={chartW} height={Math.max(0, (padTop + chartH) - yLowerAnomaly)} fill="rgba(239, 68, 68, 0.08)" />

          {/* Warning Bands */}
          {threshold > 2.0 && (
            <>
              <rect x={padLeft} y={yUpperAnomaly} width={chartW} height={Math.max(0, yUpperWarning - yUpperAnomaly)} fill="rgba(245, 158, 11, 0.07)" />
              <rect x={padLeft} y={yLowerWarning} width={chartW} height={Math.max(0, yLowerAnomaly - yLowerWarning)} fill="rgba(245, 158, 11, 0.07)" />
            </>
          )}

          {/* Safe Normal Zone (-2σ to +2σ) */}
          <rect x={padLeft} y={yUpperWarning} width={chartW} height={Math.max(0, yLowerWarning - yUpperWarning)} fill="rgba(59, 130, 246, 0.03)" />

          {/* Upper Anomaly Threshold Line */}
          <line x1={padLeft} y1={yUpperAnomaly} x2={w - padRight} y2={yUpperAnomaly} stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.85" />
          <text x={w - padRight - 6} y={yUpperAnomaly - 5} textAnchor="end" fill="#ef4444" fontSize="10" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
            +{threshold.toFixed(1)}σ Anomaly ({Math.round(meanVal + threshold * stddevVal)} W)
          </text>

          {/* Lower Anomaly Threshold Line */}
          {yLowerAnomaly < padTop + chartH && (
            <>
              <line x1={padLeft} y1={yLowerAnomaly} x2={w - padRight} y2={yLowerAnomaly} stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.85" />
              <text x={w - padRight - 6} y={yLowerAnomaly + 12} textAnchor="end" fill="#ef4444" fontSize="10" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
                -{threshold.toFixed(1)}σ Anomaly ({Math.max(0, Math.round(meanVal - threshold * stddevVal))} W)
              </text>
            </>
          )}

          {/* Mean Baseline Line (Z = 0) */}
          <line x1={padLeft} y1={yZero} x2={w - padRight} y2={yZero} stroke="#64748b" strokeWidth="1.4" strokeDasharray="3 3" />
          <text x={padLeft + 8} y={yZero - 5} fill="#64748b" fontSize="10" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
            μ Baseline (0σ · {Math.round(meanVal)} W)
          </text>

          {/* Y-Axis tick labels */}
          {[-3, -2, -1, 0, 1, 2, 3].map(tickZ => {
            if (tickZ > maxZ || tickZ < -maxZ) return null
            const yPos = getY(tickZ)
            return (
              <g key={tickZ}>
                <line x1={padLeft - 4} y1={yPos} x2={padLeft} y2={yPos} stroke="#cbd5e1" strokeWidth="1" />
                <text x={padLeft - 8} y={yPos + 4} textAnchor="end" fill="#94a3b8" fontSize="10" fontWeight="600" fontFamily="Inter, system-ui, sans-serif">
                  {tickZ > 0 ? `+${tickZ}σ` : tickZ === 0 ? '0σ' : `${tickZ}σ`}
                </text>
              </g>
            )
          })}

          {/* Smooth Z-Score Trend Line */}
          {smoothLine && (
            <path d={smoothLine} fill="none" stroke="#2563eb" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          )}

          {/* Data Points */}
          {svgPoints.map((p, i) => {
            const isHovered = activePoint && activePoint.index === p.index
            let fillCol = '#3b82f6'
            let radius = isHovered ? 6.5 : (p.isAnomaly ? 6 : p.isWarning ? 4.5 : 3.5)

            if (p.isAnomaly) fillCol = '#ef4444'
            else if (p.isWarning) fillCol = '#f59e0b'

            return (
              <g key={i}>
                {p.isAnomaly && (
                  <circle cx={p.x} cy={p.y} r="10" fill="none" stroke="#ef4444" strokeWidth="1.8" filter="url(#anomalyGlow)">
                    <animate attributeName="r" values="6;14;6" dur="1.8s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.9;0.2;0.9" dur="1.8s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={radius}
                  fill={fillCol}
                  stroke="#ffffff"
                  strokeWidth={isHovered ? 2.5 : 1.5}
                />
              </g>
            )
          })}

          {/* X labels */}
          {labelIndices.map((idx) => {
            const p = svgPoints[idx]
            if (!p) return null
            return (
              <text key={idx} x={p.x} y={h - 12} textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="Inter, system-ui, sans-serif">
                {formatTime(p.recorded_at)}
              </text>
            )
          })}

          {/* Active hover crosshair */}
          {activePoint && (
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
          )}
        </svg>

        {/* Hover Tooltip */}
        {activePoint && (
          <div
            className="chart-floating-tooltip"
            style={{
              left: Math.min(Math.max(activePoint.x - 80, 10), w - 180),
              top: Math.max(10, activePoint.y - 75)
            }}
          >
            <div className="tooltip-title">⏱ {formatTime(activePoint.recorded_at)}</div>
            <div className="tooltip-row">
              <span>Power:</span>
              <strong>{activePoint.power} W</strong>
            </div>
            <div className="tooltip-row">
              <span>Z-Score:</span>
              <strong style={{ color: activePoint.isAnomaly ? '#ef4444' : activePoint.isWarning ? '#f59e0b' : '#3b82f6' }}>
                {activePoint.z >= 0 ? `+${activePoint.z.toFixed(2)}` : activePoint.z.toFixed(2)}σ
              </strong>
            </div>
            <div className="tooltip-sub" style={{ fontWeight: 700, color: activePoint.isAnomaly ? '#ef4444' : activePoint.isWarning ? '#d97706' : '#059669' }}>
              {activePoint.isAnomaly ? '🚨 Critical Anomaly' : activePoint.isWarning ? '⚠️ Warning Deviation' : '✅ Normal Range'}
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="zscore-legend">
        <div className="legend-item">
          <span className="legend-dot normal"></span>
          <span>Normal Baseline (&lt; 2.0σ)</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot warning"></span>
          <span>Warning Deviation (2.0σ – {threshold.toFixed(1)}σ)</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot danger"></span>
          <span>Critical Anomaly (&gt; {threshold.toFixed(1)}σ Outlier)</span>
        </div>
        <div style={{ marginLeft: 'auto', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.78rem' }}>
          Standardized Gaussian: <code>Z = (P - μ) / σ</code>
        </div>
      </div>
    </div>
  )
}
