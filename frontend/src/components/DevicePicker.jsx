import { usePolling } from '../lib/usePolling'

/* ===== Chooses one device, or all of them ('') ===== */
export function DevicePicker({ value, onChange }) {
  const { data: devices } = usePolling('/devices', 15000)
  if (!devices || devices.length < 2) return null
  return (
    <div className="device-picker">
      <label className="form-label" htmlFor="device-picker">Device</label>
      <select id="device-picker" className="form-select" value={value} onChange={e => onChange(e.target.value)}>
        <option value="">All devices</option>
        {devices.map(d => <option key={d.device_id} value={d.device_id}>{d.label ? `${d.label} (${d.device_id})` : d.device_id}</option>)}
      </select>
    </div>
  )
}
