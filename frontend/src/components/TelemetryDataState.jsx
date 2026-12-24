export function TelemetryDataState({ status = 'loading', height = 220, label = 'graph' }) {
  const message = status === 'unavailable'
    ? 'Backend or database is unavailable. Waiting for telemetry...'
    : status === 'empty'
      ? 'No telemetry has been received from the database yet.'
      : 'Loading live telemetry from the backend...'

  return (
    <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '0.9rem', textAlign: 'center', padding: 20 }}>
      📡 {message} The {label} will appear automatically when data arrives.
    </div>
  )
}
