import { LimitField } from './LimitField'
import { formatNum, formatTime, formatDate } from '../lib/format'

const lastSeen = time => {
  if (!time) return 'Never'
  return new Date(time).toDateString() === new Date().toDateString() ? formatTime(time) : formatDate(time)
}

/* ===== All devices with their load and relay ===== */
export function DeviceTable({ devices, busy, onSwitch, onLimit }) {
  return (
    <div className="table-responsive">
      <table className="custom-table">
        <thead>
          <tr>
            <th>Device</th>
            <th>Load</th>
            <th>Alert Above</th>
            <th>Last Reading</th>
            <th>Status</th>
            <th>Mode</th>
            <th>Relay Control</th>
          </tr>
        </thead>
        <tbody>
          {devices.map(d => (
            <tr key={d.device_id}>
              <td>
                <div className="device-name">{d.label || d.device_id}</div>
                {d.label && <div className="device-id">{d.device_id}</div>}
                {!d.registered_at && <div className="device-id">Not registered yet</div>}
              </td>
              <td>{d.online ? `${formatNum(d.power_watts, 0)} W` : '—'}</td>
              <td><LimitField device={d} onSave={onLimit} /></td>
              <td>{lastSeen(d.last_seen)}</td>
              <td><span className={`nav-badge ${d.online ? 'green' : 'amber'}`}>{d.online ? 'Online' : 'Offline'}</span></td>
              <td><span className={`nav-badge ${d.control_mode === 'AUTO' ? 'blue' : 'amber'}`}>{d.control_mode}</span></td>
              <td>
                <button className={`btn btn-sm ${d.relay_state === 'ON' ? 'btn-danger' : 'btn-success'}`} disabled={busy === d.device_id} onClick={() => onSwitch(d)}>
                  {d.relay_state === 'ON' ? 'Cut Power' : 'Restore Power'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
