import { useState } from 'react'
import { formatNum } from '../lib/format'

export const DEVICE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16']

/* ===== SVG Donut/Pie Chart (generic, reusable, polished) ===== */
export function PieChart({ data = [], size = 220, thickness = 32, centerLabel = '', centerSublabel = '' }) {
  const [hoverIdx, setHoverIdx] = useState(null)
  const total = data.reduce((a, d) => a + d.value, 0)
  const r = (size - thickness) / 2
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * r
  let cumulative = 0

  if (!total) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: size, color: '#94a3b8', fontSize: '0.9rem' }}>
        🥧 No data to visualize yet...
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0, overflow: 'visible' }}>
        <g transform={`rotate(-90 ${cx} ${cy})`}>
          {data.map((d, i) => {
            const frac = d.value / total
            const dash = frac * circumference
            const gap = circumference - dash
            const isHovered = hoverIdx === i
            const strokeW = isHovered ? thickness + 4 : thickness
            const offset = -cumulative
            cumulative += dash

            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={d.color}
                strokeWidth={strokeW}
                strokeDasharray={`${Math.max(0, dash - (data.length > 1 ? 3 : 0))} ${gap + (data.length > 1 ? 3 : 0)}`}
                strokeDashoffset={offset}
                strokeLinecap={data.length === 1 ? 'butt' : 'round'}
                style={{
                  cursor: 'pointer',
                  transition: 'stroke-width 0.2s ease, opacity 0.2s ease',
                  opacity: hoverIdx == null || isHovered ? 1 : 0.6
                }}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            )
          })}
        </g>
        {centerLabel && (
          <text x={cx} y={cy - 2} textAnchor="middle" fontSize="20" fontWeight="800" fill="var(--text-title)" fontFamily="Inter, system-ui, sans-serif">
            {hoverIdx != null ? formatNum(data[hoverIdx].value, 1) : centerLabel}
          </text>
        )}
        {centerSublabel && (
          <text x={cx} y={cy + 18} textAnchor="middle" fontSize="11" fontWeight="600" fill="#94a3b8" fontFamily="Inter, system-ui, sans-serif">
            {hoverIdx != null ? data[hoverIdx].label : centerSublabel}
          </text>
        )}
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 150 }}>
        {data.map((d, i) => (
          <div
            key={i}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.82rem',
              cursor: 'pointer',
              opacity: hoverIdx == null || hoverIdx === i ? 1 : 0.5,
              transition: 'opacity 0.15s ease'
            }}
          >
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: d.color, display: 'inline-block', flexShrink: 0, boxShadow: hoverIdx === i ? `0 0 8px ${d.color}` : 'none' }} />
            <span style={{ color: 'var(--text-title)', fontWeight: 600 }}>{d.label}</span>
            <span style={{ color: 'var(--text-muted)', marginLeft: 'auto', fontWeight: 700 }}>{formatNum((d.value / total) * 100, 1)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}
