import { useRef, useState } from 'react'
import { formatNum } from '../lib/format'
import { useContainerWidth } from './chartGeometry'

const PAD = { top: 16, right: 12, bottom: 30, left: 44 }
const dayLabel = day => new Date(`${day}T12:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' })

/** A round step that gives about four grid lines */
function gridStep(max) {
  const rough = max / 4
  const size = 10 ** Math.floor(Math.log10(rough))
  return [1, 2, 5, 10].map(n => n * size).find(step => step >= rough)
}

/* ===== Energy per day of one month ===== */
export function MonthlyChart({ days, tariff, height = 240 }) {
  const containerRef = useRef(null)
  const width = useContainerWidth(containerRef, 800)
  const [hovered, setHovered] = useState(null)

  const chartW = Math.max(10, width - PAD.left - PAD.right)
  const chartH = height - PAD.top - PAD.bottom
  const step = gridStep(Math.max(...days.map(d => d.kwh), 0.1))
  const top = Math.ceil(Math.max(...days.map(d => d.kwh), 0.1) / step) * step
  const slot = chartW / days.length
  const barW = Math.min(24, Math.max(2, slot - 2))
  const labelEvery = Math.ceil(days.length / Math.max(1, Math.floor(chartW / 60)))
  const y = kwh => PAD.top + chartH - (kwh / top) * chartH
  const active = hovered == null ? null : days[hovered]

  return (
    <div ref={containerRef} style={{ position: 'relative', height }} onPointerLeave={() => setHovered(null)}>
      <svg width={width} height={height} role="img" aria-label="Energy per day in kWh" style={{ display: 'block' }}>
        {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map(value => (
          <g key={value}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} stroke="#e2e8f0" />
            <text x={PAD.left - 8} y={y(value) + 4} textAnchor="end" fontSize="11" fill="#64748b">{Number(value.toFixed(3))}</text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = PAD.left + i * slot + (slot - barW) / 2
          const barH = (d.kwh / top) * chartH
          const r = Math.min(4, barW / 2, barH)
          return (
            <g key={d.day} onPointerEnter={() => setHovered(i)}>
              {barH > 0 && <path d={`M${x},${PAD.top + chartH} v${r - barH} q0,${-r} ${r},${-r} h${barW - 2 * r} q${r},0 ${r},${r} v${barH - r} z`} fill={hovered === i ? '#1e40af' : '#3b82f6'} />}
              {i % labelEvery === 0 && <text x={x + barW / 2} y={height - 10} textAnchor="middle" fontSize="11" fill="#64748b">{Number(d.day.slice(-2))}</text>}
              <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={chartH} fill="transparent" />
            </g>
          )
        })}
      </svg>
      {active && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(PAD.left + (hovered + 0.5) * slot, 70), width - 70), top: Math.max(0, y(active.kwh) - 56) }}>
          <strong>{formatNum(active.kwh, 2)} kWh</strong>
          <span>{dayLabel(active.day)} · ${formatNum(active.kwh * tariff, 2)}</span>
        </div>
      )}
    </div>
  )
}
