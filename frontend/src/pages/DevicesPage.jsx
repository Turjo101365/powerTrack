import { useEffect, useState } from 'react'
import { API } from '../lib/api'

/* ===== 5. DEVICE & GRID MANAGEMENT PAGE ===== */
export function DevicesPage() {
  const [deviceId, setDeviceId] = useState('')
  const [deviceLabel, setDeviceLabel] = useState('')
  const [relayState, setRelayState] = useState('ON')
  const [controlMode, setControlMode] = useState('AUTO')
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    fetch(`${API}/devices/relay`)
      .then(r => r.json())
      .then(d => {
        if (d.relay_state) setRelayState(d.relay_state)
        if (d.control_mode) setControlMode(d.control_mode)
      })
      .catch(() => {})
  }, [])

  async function toggleRelay() {
    const newState = relayState === 'ON' ? 'OFF' : 'ON'
    try {
      const r = await fetch(`${API}/devices/relay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relay_state: newState, control_mode: 'MANUAL', triggered_by: 'user-dashboard' })
      })
      const j = await r.json()
      if (j.ok && j.state) {
        setRelayState(j.state.relay_state)
        setControlMode(j.state.control_mode)
      }
    } catch {
      setRelayState(newState)
    }
  }

  async function registerDevice(e) {
    e.preventDefault()
    setMsg(null)
    if (!deviceId) return setMsg({ type: 'error', text: 'Device ID is required' })
    try {
      const r = await fetch(`${API}/devices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ device_id: deviceId, label: deviceLabel })
      })
      const j = await r.json()
      setMsg({ type: 'success', text: `Node ${deviceId} registered (${j.stored || 'ok'})` })
      setDeviceId('')
      setDeviceLabel('')
    } catch {
      setMsg({ type: 'error', text: 'Registration failed' })
    }
  }

  return (
    <div className="section-grid">
      <div className="main-col">
        {/* Device Inventory */}
        <div className="panel-card">
          <div className="panel-header">
            <div className="panel-title-area">
              <span className="panel-icon">🔌</span>
              <div>
                <h3 className="panel-title">Connected Smart Grid Inventory</h3>
                <div className="panel-subtitle">IoT Nodes, PZEM sensors, and automated relay modules (Phase 7)</div>
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Node ID</th>
                  <th>Type</th>
                  <th>Location / Label</th>
                  <th>Relay Control</th>
                  <th>Mode</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontWeight: '700', color: 'var(--brand-primary-light)' }}>esp32-main-01</td>
                  <td>ESP32 + PZEM-004T</td>
                  <td>Main Electrical Panel</td>
                  <td>
                    <button className={`btn btn-sm ${relayState === 'ON' ? 'btn-danger' : 'btn-success'}`} onClick={toggleRelay}>
                      {relayState === 'ON' ? 'Cut Power (Relay OFF)' : 'Restore Power (Relay ON)'}
                    </button>
                  </td>
                  <td>
                    <span className={`nav-badge ${controlMode === 'AUTO' ? 'blue' : 'amber'}`}>{controlMode}</span>
                  </td>
                  <td><span className={`nav-badge ${relayState === 'ON' ? 'green' : 'amber'}`}>{relayState === 'ON' ? 'Connected' : 'Power Cut'}</span></td>
                </tr>
                <tr>
                  <td style={{ fontWeight: '700', color: 'var(--brand-primary-light)' }}>esp32-hvac-02</td>
                  <td>Smart Relay Module</td>
                  <td>HVAC Air Conditioner</td>
                  <td>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Auto Peak Cut</span>
                  </td>
                  <td><span className="nav-badge blue">AUTO</span></td>
                  <td><span className="nav-badge blue">Standby</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="side-col">
        {/* Register Node Form */}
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
              <label className="form-label">Device ID *</label>
              <input className="form-input-text" placeholder="e.g. esp32-node-03" value={deviceId} onChange={e => setDeviceId(e.target.value)} />
            </div>
            <div className="form-field">
              <label className="form-label">Location / Label</label>
              <input className="form-input-text" placeholder="e.g. Kitchen Appliance Line" value={deviceLabel} onChange={e => setDeviceLabel(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Register Node</button>
            {msg && (
              <div style={{ marginTop: 12, padding: 10, borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', background: msg.type === 'success' ? 'var(--emerald-bg)' : 'var(--rose-bg)', color: msg.type === 'success' ? 'var(--emerald-main)' : 'var(--rose-main)' }}>
                {msg.text}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
