import { useState } from 'react'
import { request } from '../lib/api'
import { usePolling } from '../lib/usePolling'
import { DeviceTable } from '../components/DeviceTable'
import { RegisterDevice } from '../components/RegisterDevice'
import { TelemetryDataState } from '../components/TelemetryDataState'

/* ===== 5. DEVICE & GRID MANAGEMENT PAGE ===== */
export function DevicesPage() {
  const { data: devices, status, reload } = usePolling('/devices', 5000)
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)

  /** Runs a change for one device and shows the new state, or why it was refused. True when it worked. */
  async function change(device, path, options) {
    setBusy(device.device_id)
    setError(null)
    try {
      await request(path, options)
      await reload()
      return true
    } catch (err) {
      setError(`${device.label || device.device_id}: ${err.message}`)
      return false
    } finally {
      setBusy(null)
    }
  }

  const switchRelay = device => change(device, '/devices/relay', {
    method: 'POST',
    body: { device_id: device.device_id, relay_state: device.relay_state === 'ON' ? 'OFF' : 'ON', control_mode: 'MANUAL', triggered_by: 'user-dashboard' }
  })

  const setLimit = (device, max_watts) => change(device, `/devices/${encodeURIComponent(device.device_id)}/limit`, { method: 'PUT', body: { max_watts } })

  return (
    <>
      <div className="panel-card">
        <div className="panel-header">
          <div className="panel-title-area">
            <span className="panel-icon">🔌</span>
            <div>
              <h3 className="panel-title">Connected Smart Grid Inventory</h3>
              <div className="panel-subtitle">Every device that is registered or sends readings</div>
            </div>
          </div>
        </div>

        {error && <div className="notice error" role="alert">{error}</div>}
        {devices?.length
          ? <DeviceTable devices={devices} busy={busy} onSwitch={switchRelay} onLimit={setLimit} />
          : <TelemetryDataState status={status === 'ready' ? 'empty' : status} height={180} label="device list" />}
      </div>

      <div className="register-device">
        <RegisterDevice onSaved={reload} />
      </div>
    </>
  )
}
