/* ===== Sidebar Navigation Component ===== */
export function SidebarNav({ page, setPage, isConnected, openAlerts, open }) {
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`} id="sidebar">
      <div className="sidebar-header">
        <div className="brand-icon">⚡</div>
        <div>
          <div className="brand-title">PowerTrack</div>
          <div className="brand-tag">AI Smart Grid</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-group-title">Main Menu</div>
        <button className={`nav-link ${page === 'home' ? 'active' : ''}`} aria-current={page === 'home' ? 'page' : undefined} onClick={() => setPage('home')}>
          <span className="nav-icon">🏠</span> Overview Home
        </button>
        <button className={`nav-link ${page === 'monitoring' ? 'active' : ''}`} aria-current={page === 'monitoring' ? 'page' : undefined} onClick={() => setPage('monitoring')}>
          <span className="nav-icon">📈</span> Live Monitoring
          <span className="nav-badge green">Live</span>
        </button>

        <div className="nav-group-title">AI Intelligence</div>
        <button className={`nav-link ${page === 'predictions' ? 'active' : ''}`} aria-current={page === 'predictions' ? 'page' : undefined} onClick={() => setPage('predictions')}>
          <span className="nav-icon">🧠</span> AI Analytics
          <span className="nav-badge blue">ML</span>
        </button>
        <button className={`nav-link ${page === 'recommendations' ? 'active' : ''}`} aria-current={page === 'recommendations' ? 'page' : undefined} onClick={() => setPage('recommendations')}>
          <span className="nav-icon">💡</span> Insights & Actions
          <span className="nav-badge amber">Save</span>
        </button>

        <div className="nav-group-title">Management</div>
        <button className={`nav-link ${page === 'devices' ? 'active' : ''}`} aria-current={page === 'devices' ? 'page' : undefined} onClick={() => setPage('devices')}>
          <span className="nav-icon">🔌</span> IoT Devices
        </button>
        <button className={`nav-link ${page === 'alerts' ? 'active' : ''}`} aria-current={page === 'alerts' ? 'page' : undefined} onClick={() => setPage('alerts')}>
          <span className="nav-icon">🔔</span> Alerts
          {openAlerts > 0 && <span className="nav-badge rose">{openAlerts}</span>}
        </button>
        <button className={`nav-link ${page === 'reports' ? 'active' : ''}`} aria-current={page === 'reports' ? 'page' : undefined} onClick={() => setPage('reports')}>
          <span className="nav-icon">💰</span> Cost & Tariff
        </button>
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
