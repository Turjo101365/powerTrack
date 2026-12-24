import { useState } from 'react'
import { request } from '../lib/api'

/* ===== Form that registers a device or gives it a new label ===== */
export function RegisterDevice({ onSaved }) {
  const [deviceId, setDeviceId] = useState('')
  const [deviceLabel, setDeviceLabel] = useState('')
  const [msg, setMsg] = useState(null)

  async function registerDevice(e) {
    e.preventDefault()
    setMsg(null)
    if (!deviceId.trim()) return setMsg({ type: 'error', text: 'Device ID is required' })
    try {
      await request('/devices', { method: 'POST', body: { device_id: deviceId, label: deviceLabel } })
      setMsg({ type: 'success', text: `${deviceId.trim()} is registered` })
      setDeviceId('')
      setDeviceLabel('')
      onSaved()
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    }
  }

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-area">
          <span className="panel-icon">➕</span>
          <div>
            <h3 className="panel-title">Register IoT Sensor</h3>
            <div className="panel-subtitle">Add new ESP32 / PZEM node</div>
          </div>
        </div>
      </div>

      <form onSubmit={registerDevice}>
        <div className="form-field">
          <label className="form-label" htmlFor="device-id">Device ID *</label>
          <input id="device-id" className="form-input-text" maxLength={50} placeholder="e.g. esp32-node-03" value={deviceId} onChange={e => setDeviceId(e.target.value)} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="device-label">Location / Label</label>
          <input id="device-label" className="form-input-text" maxLength={100} placeholder="e.g. Kitchen Appliance Line" value={deviceLabel} onChange={e => setDeviceLabel(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Register Node</button>
        {msg && <div className={`notice ${msg.type}`} role="status">{msg.text}</div>}
      </form>
    </div>
  )
}
