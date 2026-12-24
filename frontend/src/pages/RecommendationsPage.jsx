/* ===== 4. AI RECOMMENDATIONS & INSIGHTS PAGE ===== */
export function RecommendationsPage({ recs }) {
  return (
    <div style={{ maxWidth: 850 }}>
      <div className="panel-card">
        <div className="panel-header">
          <div className="panel-title-area">
            <span className="panel-icon">💡</span>
            <div>
              <h3 className="panel-title">Prioritized AI Action Center</h3>
              <div className="panel-subtitle">Personalized energy-saving & fault prevention suggestions</div>
            </div>
          </div>
        </div>

        {recs.length ? (
          recs.map((r, i) => (
            <div className="rec-box" key={i} style={{ marginBottom: 18, padding: 20 }}>
              <div className={`rec-icon-wrapper ${r.level}`}>
                {r.level === 'warning' ? '⚠️' : r.level === 'high' ? '🚨' : '💡'}
              </div>
              <div className="rec-content-area" style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <h4>{r.level === 'high' ? 'High Consumption Alert' : r.level === 'warning' ? 'Anomaly Warning' : 'Energy Optimization'}</h4>
                  <span className={`nav-badge ${r.level === 'high' ? 'amber' : r.level === 'warning' ? 'green' : 'blue'}`}>
                    {r.level.toUpperCase()}
                  </span>
                </div>
                <p style={{ fontSize: '0.9rem', marginBottom: 14 }}>{r.text}</p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => alert('Simulating smart relay automation trigger...')}>
                    ⚡ Auto-Optimize Relay
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => alert('Recommendation acknowledged.')}>
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>✨</div>
            <div style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--text-title)' }}>All systems optimized!</div>
            <div style={{ fontSize: '0.85rem', marginTop: 4 }}>No actionable energy alerts at this time.</div>
          </div>
        )}
      </div>
    </div>
  )
}
