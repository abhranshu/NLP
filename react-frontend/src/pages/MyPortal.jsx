import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import TopNav from '../components/TopNav'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'

const API_BASE = 'http://localhost:8000'

const STATUS_BADGE = {
  submitted:    { cls: 'badge-progress',  label: 'In Progress' },
  under_review: { cls: 'badge-progress',  label: 'In Progress' },
  resolved:     { cls: 'badge-resolved',  label: 'Resolved' },
  rejected:     { cls: 'badge-action',    label: 'Action Required' },
}

export default function MyPortal() {
  const [complaints, setComplaints] = useState([])
  const [metrics, setMetrics] = useState({ total: 0, resolved: 0, inProgress: 0, actionRequired: 0 })
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return
    fetch(`${API_BASE}/api/complaint/list/mine`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => {
        const list = data.complaints || []
        setComplaints(list)
        setMetrics({
          total: data.total || list.length,
          resolved: list.filter(c => c.status === 'resolved').length,
          inProgress: list.filter(c => ['submitted', 'under_review'].includes(c.status)).length,
          actionRequired: list.filter(c => c.status === 'rejected').length,
        })
      })
      .catch(() => {})
  }, [token])

  const metricCards = [
    { icon: 'folder_shared', color: 'var(--primary)', val: metrics.total, label: 'Total Filed', badge: 'Lifetime', badgeBg: 'rgba(0,0,60,0.1)', badgeColor: 'var(--primary)' },
    { icon: 'check_circle', color: 'var(--on-tertiary-container)', val: metrics.resolved, label: 'Resolved', badge: `${metrics.total ? Math.round((metrics.resolved / metrics.total) * 100) : 84}% Rate`, badgeBg: 'var(--tertiary-fixed)', badgeColor: 'var(--on-tertiary-fixed-variant)' },
    { icon: 'pending_actions', color: 'var(--surface-tint)', val: metrics.inProgress, label: 'In Progress', badge: 'Active', badgeBg: 'var(--primary-fixed)', badgeColor: 'var(--on-primary-fixed-variant)' },
    { icon: 'error', color: 'var(--secondary)', val: metrics.actionRequired, label: 'Action Required', badge: 'Urgent', badgeBg: 'var(--secondary-fixed)', badgeColor: 'var(--on-secondary-fixed-variant)' },
  ]

  const SAMPLE_COMPLAINTS = [
    { ticket_id: '#GR-9921', original_text: 'Delayed Pension Disbursement', dept_name: 'Department of Post', submitted_at: '2024-10-12', status: 'submitted' },
    { ticket_id: '#GR-8842', original_text: 'Broadband Connectivity Issue', dept_name: 'Telecommunications', submitted_at: '2024-10-05', status: 'resolved' },
    { ticket_id: '#GR-7719', original_text: 'Street Light Maintenance', dept_name: 'Urban Development', submitted_at: '2024-09-28', status: 'rejected' },
    { ticket_id: '#GR-6651', original_text: 'Water Billing Discrepancy', dept_name: 'Water Resources', submitted_at: '2024-09-15', status: 'resolved' },
  ]
  const displayComplaints = complaints.length ? complaints : SAMPLE_COMPLAINTS

  return (
    <div className="app-shell">
      <TopNav />
      <div className="page-with-sidebar" style={{ flex: 1 }}>
        <Sidebar />
        <main className="main-content">
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <header style={{ marginBottom: 40 }}>
              <h1 className="headline-md newsreader" style={{ color: 'var(--primary)', marginBottom: 8 }}>
                {token ? 'Welcome back' : 'My Portal'}
              </h1>
              <p className="body-md" style={{ color: 'var(--on-surface-variant)' }}>
                Centralized Public Grievance Redress and Monitoring System (CPGRAMS)
              </p>
              {!token && (
                <div style={{ marginTop: 12, padding: '12px 16px', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 4, fontSize: 14, color: '#92400e' }}>
                  ⚠️ You are viewing sample data. Please log in to see your actual grievances.
                </div>
              )}
            </header>

            {/* Metrics */}
            <div className="metric-grid">
              {metricCards.map(m => (
                <div key={m.label} className="metric-card" style={{ borderTopColor: m.color }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                    <span className="material-symbols-outlined" style={{ color: m.color, fontSize: 32 }}>{m.icon}</span>
                    <span style={{ background: m.badgeBg, color: m.badgeColor, padding: '2px 8px', fontSize: 11, fontWeight: 700, borderRadius: 4 }}>{m.badge}</span>
                  </div>
                  <div className="metric-card__val" style={{ color: m.color }}>{String(m.val).padStart(2, '0')}</div>
                  <div className="caption label-bold" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>{m.label}</div>
                </div>
              ))}
            </div>

            {/* Main content */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
              {/* Table */}
              <section>
                <div className="card">
                  <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--outline-variant)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 className="headline-sm newsreader" style={{ color: 'var(--primary)' }}>Recent Grievances</h3>
                    <button style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                      View All <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_forward</span>
                    </button>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="grievance-table">
                      <thead>
                        <tr>
                          <th>ID</th><th>Subject</th><th>Department</th><th>Date</th><th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayComplaints.map(c => {
                          const b = STATUS_BADGE[c.status] || STATUS_BADGE.submitted
                          return (
                            <tr key={c.ticket_id}>
                              <td><span style={{ color: 'var(--primary)', fontWeight: 700 }}>{c.ticket_id}</span></td>
                              <td>{c.original_text || c.subject || '—'}</td>
                              <td>{c.dept_name || '—'}</td>
                              <td style={{ color: 'var(--on-surface-variant)' }}>{new Date(c.submitted_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                              <td>
                                <span className={`badge ${b.cls}`}>
                                  <span className="badge-dot" />
                                  {b.label}
                                </span>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>

              {/* Sidebar widgets */}
              <aside style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div className="cta-card">
                  <span className="material-symbols-outlined cta-card__bg">gavel</span>
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <h3 className="headline-sm newsreader" style={{ marginBottom: 8 }}>Need to raise a concern?</h3>
                    <p style={{ color: 'var(--primary-fixed-dim)', fontSize: 14, marginBottom: 24 }}>Experience our simplified AI-assisted grievance filing process for faster resolution.</p>
                    <Link to="/file-complaint">
                      <button className="cta-card__btn">
                        <span className="material-symbols-outlined">edit_note</span>
                        Start New Application
                      </button>
                    </Link>
                  </div>
                </div>

                <div className="card" style={{ padding: 24 }}>
                  <h4 className="label-bold" style={{ color: 'var(--primary)', textTransform: 'uppercase', fontSize: 11, marginBottom: 16 }}>Quick Resources</h4>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {[
                      { icon: 'description', label: 'Download Filing Guide (PDF)' },
                      { icon: 'policy', label: 'Citizen Charter 2024' },
                      { icon: 'live_help', label: 'Frequently Asked Questions' },
                    ].map(l => (
                      <li key={l.label}>
                        <a href="#" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: 'var(--on-surface)', textDecoration: 'none' }}>
                          <span className="material-symbols-outlined" style={{ color: 'var(--on-surface-variant)', fontSize: 20 }}>{l.icon}</span>
                          <span>{l.label}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ background: 'var(--surface-container-low)', border: '1px solid var(--outline-variant)', borderRadius: 8, padding: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                    <div style={{ width: 48, height: 48, background: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.1)' }}>
                      <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>support_agent</span>
                    </div>
                    <div>
                      <h4 className="label-bold" style={{ color: 'var(--primary)' }}>Departmental Support</h4>
                      <p className="caption">Available 10 AM – 5 PM</p>
                    </div>
                  </div>
                  <p style={{ fontSize: 14, color: 'var(--on-surface-variant)', marginBottom: 12 }}>Dedicated support for technical issues during application filing.</p>
                  <a href="tel:1800-11-22-33" style={{ color: 'var(--secondary)', fontWeight: 700, fontSize: 18, textDecoration: 'none' }}>1800-11-22-33</a>
                </div>
              </aside>
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </div>
  )
}
