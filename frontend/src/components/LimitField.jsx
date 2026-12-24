import { useEffect, useState } from 'react'

/* ===== The load above which a device raises an alert; empty means no limit ===== */
export function LimitField({ device, onSave }) {
  const stored = device.max_watts == null ? '' : String(device.max_watts)
  const [value, setValue] = useState(stored)
  useEffect(() => setValue(stored), [stored])

  async function save() {
    if (value === stored) return
    // A refused limit falls back to the stored one
    if (!(await onSave(device, value === '' ? null : Number(value)))) setValue(stored)
  }

  return (
    <div className="limit-field">
      <input type="number" min="1" step="any" className="form-input-text" placeholder="None" aria-label={`Alert limit of ${device.label || device.device_id} in watts`}
        value={value} onChange={e => setValue(e.target.value)} onBlur={save} onKeyDown={e => e.key === 'Enter' && e.target.blur()} /> W
    </div>
  )
}
