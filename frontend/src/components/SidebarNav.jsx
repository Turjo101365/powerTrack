/* ===== Sidebar Navigation Component ===== */
export function SidebarNav({ page, setPage, isConnected, openAlerts }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-icon">⚡</div>
        <div>
          <div className="brand-title">PowerTrack</div>
          <div className="brand-tag">AI Smart Grid</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-group-title">Main Menu</div>
        <div className={`nav-link ${page === 'home' ? 'active' : ''}`} onClick={() => setPage('home')}>
          <span className="nav-icon">🏠</span> Overview Home
        </div>
        <div className={`nav-link ${page === 'monitoring' ? 'active' : ''}`} onClick={() => setPage('monitoring')}>
          <span className="nav-icon">📈</span> Live Monitoring
          <span className="nav-badge green">Live</span>
        </div>

        <div className="nav-group-title">AI Intelligence</div>
        <div className={`nav-link ${page === 'predictions' ? 'active' : ''}`} onClick={() => setPage('predictions')}>
          <span className="nav-icon">🧠</span> AI Analytics
          <span className="nav-badge blue">ML</span>
        </div>
        <div className={`nav-link ${page === 'recommendations' ? 'active' : ''}`} onClick={() => setPage('recommendations')}>
          <span className="nav-icon">💡</span> Insights & Actions
          <span className="nav-badge amber">Save</span>
        </div>

        <div className="nav-group-title">Management</div>
        <div className={`nav-link ${page === 'devices' ? 'active' : ''}`} onClick={() => setPage('devices')}>
          <span className="nav-icon">🔌</span> IoT Devices
        </div>
        <div className={`nav-link ${page === 'alerts' ? 'active' : ''}`} onClick={() => setPage('alerts')}>
          <span className="nav-icon">🔔</span> Alerts
          {openAlerts > 0 && <span className="nav-badge rose">{openAlerts}</span>}
        </div>
        <div className={`nav-link ${page === 'reports' ? 'active' : ''}`} onClick={() => setPage('reports')}>
          <span className="nav-icon">💰</span> Cost & Tariff
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="grid-status-card">
          <div className={`pulse-indicator ${isConnected ? 'connected' : 'disconnected'}`} />
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-title)' }}>
              {isConnected ? 'Grid Online' : 'Offline Mode'}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {isConnected ? 'API and storage reachable' : 'Check API Server'}
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
