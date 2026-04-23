import { useState } from 'react'
import TopNav from '../components/TopNav'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'

const API_BASE = 'http://localhost:8000'

const STEP_CONFIG = [
  { icon: 'description', label: 'Submitted' },
  { icon: 'visibility', label: 'Under Review' },
  { icon: 'pending_actions', label: 'Action Taken', ring: true },
  { icon: 'task_alt', label: 'Resolved', inactive: true },
]

export default function TrackStatus() {
  const [ticketId, setTicketId] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleTrack = async () => {
    if (!ticketId.trim()) { setError('Please enter a ticket ID.'); return }
    setLoading(true); setError(''); setResult(null)
    try {
      const res = await fetch(`${API_BASE}/api/status/${ticketId.trim()}`)
      if (res.ok) setResult(await res.json())
      else setError((await res.json()).detail || 'Ticket not found.')
    } catch { setError('Network error. Is the backend running?') }
    setLoading(false)
  }

  const statusStepIndex = result
    ? { submitted: 0, under_review: 1, action_taken: 2, resolved: 3 }[result.status] ?? 0
    : 2

  return (
    <div className="app-shell">
      <TopNav />
      <div className="page-with-sidebar" style={{ flex: 1 }}>
        <Sidebar />
        <main className="main-content">
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>

            {/* ── Hero search ── */}
            <section style={{ marginBottom: 48, textAlign: 'center' }}>
              <h1 className="display-lg newsreader" style={{ color: 'var(--primary)', marginBottom: 12 }}>Track Service Request</h1>
              <p className="body-lg" style={{ color: 'var(--on-surface-variant)', maxWidth: 640, margin: '0 auto 32px' }}>
                Enter your unique Ticket ID to monitor the progress of your application and view official updates from department officials.
              </p>
              <div className="search-bar">
                <span className="material-symbols-outlined" style={{ color: 'var(--outline)', marginLeft: 8 }}>search</span>
                <input
                  value={ticketId}
                  onChange={e => setTicketId(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleTrack()}
                  placeholder="Enter Ticket ID (e.g., GRV-2024-88492)"
                />
                <button className="btn-primary" style={{ padding: '14px 32px', flexShrink: 0 }} onClick={handleTrack}>
                  {loading ? 'Tracking…' : 'Track Status'}
                </button>
              </div>
              {error && <p style={{ color: 'var(--error)', marginTop: 12, fontSize: 14 }}>{error}</p>}
            </section>

            {/* ── Results ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
              {/* Timeline card */}
              <div className="card" style={{ position: 'relative' }}>
                <div className="card-primary-bar" />
                <div style={{ padding: 32 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40 }}>
                    <div>
                      <h3 className="headline-sm newsreader" style={{ color: 'var(--primary)' }}>Application Timeline</h3>
                      <p className="caption" style={{ color: 'var(--on-surface-variant)' }}>
                        {result ? `Ticket ID: ${result.ticket_id} | Submitted: ${new Date(result.submitted_at).toLocaleDateString()}` : 'Submit a ticket ID above to view timeline'}
                      </p>
                    </div>
                    {result && (
                      <span style={{ background: 'var(--tertiary-fixed)', color: 'var(--on-tertiary-fixed-variant)', padding: '4px 12px', fontSize: 13, fontWeight: 700, borderRadius: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check_circle</span>
                        {result.status.replace('_', ' ').toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* Horizontal timeline */}
                  <div className="timeline">
                    <div className="timeline__progress" style={{ width: `${(statusStepIndex / 3) * 100}%` }} />
                    {STEP_CONFIG.map((s, i) => (
                      <div key={s.label} className="timeline__step">
                        <div className={`timeline__icon${i > statusStepIndex ? ' inactive' : ''}${s.ring && i <= statusStepIndex ? ' ring' : ''}`}>
                          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{s.icon}</span>
                        </div>
                        <span className="label-bold" style={{ color: i > statusStepIndex ? '#94a3b8' : 'var(--primary)' }}>{s.label}</span>
                        <span className="caption" style={{ color: i > statusStepIndex ? '#94a3b8' : '#64748b' }}>
                          {i === 3 && result ? 'Estimated' : ''}
                        </span>
                      </div>
                    ))}
                  </div>

                  {result && (
                    <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 24, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
                      <div>
                        <p className="label-bold" style={{ color: '#94a3b8', marginBottom: 4 }}>DEPARTMENT</p>
                        <p className="body-md" style={{ fontWeight: 600 }}>{result.dept_name || 'Under Review'}</p>
                      </div>
                      <div>
                        <p className="label-bold" style={{ color: '#94a3b8', marginBottom: 4 }}>URGENCY</p>
                        <p className="body-md" style={{ fontWeight: 600, textTransform: 'capitalize' }}>{result.urgency_level || '—'}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Status + Help */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div style={{ background: 'var(--primary)', color: '#fff', padding: 24, position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', right: -40, bottom: -40, fontSize: 160, opacity: 0.08 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 160 }}>gavel</span>
                  </div>
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <h3 className="headline-sm newsreader" style={{ marginBottom: 16 }}>Current Status Update</h3>
                    <div style={{ background: 'rgba(255,255,255,0.1)', padding: 16, borderLeft: '4px solid var(--secondary-container)', marginBottom: 12 }}>
                      <p className="body-md" style={{ fontStyle: 'italic', marginBottom: 8 }}>
                        {result?.remarks || '"Grievance forwarded to District Regional Office for physical verification. Awaiting site report within 48 hours."'}
                      </p>
                      <p className="caption" style={{ color: 'var(--primary-fixed)', textAlign: 'right' }}>
                        {result ? `— ${new Date(result.updated_at || result.submitted_at).toLocaleDateString()}` : '— Oct 27, 2024'}
                      </p>
                    </div>
                    <p className="caption" style={{ marginBottom: 16 }}>Note: You will receive an SMS alert once the site report is uploaded.</p>
                    <button style={{ width: '100%', background: '#fff', color: 'var(--primary)', border: 'none', padding: '12px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                      Add Supporting Documents
                    </button>
                  </div>
                </div>

                <div className="card" style={{ padding: 24 }}>
                  <h4 className="label-bold" style={{ color: 'var(--primary)', borderBottom: '1px solid #f1f5f9', paddingBottom: 8, marginBottom: 16 }}>NEED HELP?</h4>
                  {[
                    { icon: 'phone_in_talk', label: 'Helpline (Toll-Free)', value: '1800-11-2024' },
                    { icon: 'mail', label: 'Email Support', value: 'pg-portal@nic.in' },
                  ].map(h => (
                    <div key={h.label} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                      <span className="material-symbols-outlined" style={{ color: 'var(--secondary)' }}>{h.icon}</span>
                      <div className="caption">
                        <p style={{ fontWeight: 700 }}>{h.label}</p>
                        <p>{h.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Map strip */}
            <div className="map-strip" style={{ marginTop: 24, borderRadius: 2 }}>
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBiXpO6L6CRhhdXT1ivfZSuySIuib5Rm6ZjuHnU8pCI2XlMbDpB1TjyvTIash5B8ERnEtBi_OzjA-XzUOYobP-F0vOaKAM8yFr8ZPDcKCFQCgg1tkfoExxO77P6sbA_Nf322gkYn4OXC6GJYTVHhF4rcvBD64riY9cwCyV0aj6f8vRaKEdg_BnGQDkq5OXewCZl05dgCAP0pdze-7OjZ_5daKBHgAsNrxaGD88CEDFJhSP-GVqPyHE0OP3yrXl88tRZc7b04jRDwGw"
                alt="Office location map"
              />
              <div className="map-strip__overlay">
                <div style={{ maxWidth: 400 }}>
                  <h4 className="headline-sm newsreader" style={{ color: 'var(--primary)', marginBottom: 8 }}>Office of Redressal</h4>
                  <p className="body-md" style={{ color: 'var(--on-surface-variant)' }}>Your grievance is being processed at the Regional Center, Block C, Pragati Maidan, New Delhi – 110001.</p>
                  <div style={{ marginTop: 16, display: 'flex', gap: 16 }}>
                    {['View on Map', 'Office Contact'].map(l => (
                      <button key={l} style={{ background: 'none', border: 'none', borderBottom: '2px solid var(--primary)', color: 'var(--primary)', fontWeight: 700, fontSize: 14, cursor: 'pointer', paddingBottom: 2 }}>{l}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </div>
  )
}
