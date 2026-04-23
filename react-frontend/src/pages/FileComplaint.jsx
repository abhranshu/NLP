import { useState } from 'react'
import TopNav from '../components/TopNav'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'

const API_BASE = 'http://localhost:8000'

/* ── urgency color helper ── */
const URGENCY_STYLE = {
  high:   { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5', label: 'HIGH' },
  medium: { bg: '#fffbeb', color: '#d97706', border: '#fcd34d', label: 'MEDIUM' },
  low:    { bg: '#f0fdf4', color: '#16a34a', border: '#86efac', label: 'LOW' },
}

function UrgencyBadge({ level }) {
  const s = URGENCY_STYLE[level] || URGENCY_STYLE.low
  return (
    <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
      {s.label}
    </span>
  )
}

/* ── Result panel shown after successful submission ── */
function SubmitResultPanel({ result, onReset }) {
  const form = result.form || {}
  const routing = form.routing || {}
  const complaint = form.complaint || {}
  const complainant = form.complainant || {}
  const completeness = form.completeness || {}

  const missingRequired = completeness.missing_required || []
  const missingOptional = completeness.missing_optional || []
  const score = completeness.score ?? null

  const [copied, setCopied] = useState(false)
  const copyTicket = () => {
    navigator.clipboard.writeText(result.ticket_id)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const fields = [
    { label: 'Department',         value: routing.dept_name || '—' },
    { label: 'Department Contact', value: routing.dept_contact ? `📞 ${routing.dept_contact}` : '—' },
    { label: 'Urgency',            value: <UrgencyBadge level={complaint.urgency_level} /> },
    { label: 'Language',           value: complaint.language || 'English' },
    { label: 'Intent',             value: complaint.intent?.replace(/_/g, ' ') || '—' },
    { label: 'Extracted Name',     value: complainant.name || <em style={{ color: '#94a3b8' }}>Not found</em> },
    { label: 'Extracted Location', value: complaint.location || <em style={{ color: '#94a3b8' }}>Not found</em> },
    { label: 'Incident Date',      value: complaint.incident_date || <em style={{ color: '#94a3b8' }}>Not found</em> },
    { label: 'Routing Confidence', value: routing.routing_confidence != null ? `${Math.round(routing.routing_confidence * 100)}%` : '—' },
    { label: 'Processing Time',    value: `${result.processing_time_ms} ms` },
  ]

  return (
    <div style={{ marginTop: 40 }}>
      {/* ── Success header ── */}
      <div style={{ background: 'var(--primary)', color: '#fff', padding: '28px 32px', borderRadius: '8px 8px 0 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined fill-1" style={{ color: 'var(--tertiary-fixed)', fontSize: 28 }}>task_alt</span>
          </div>
          <div>
            <p style={{ fontSize: 12, opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Complaint Submitted Successfully</p>
            <h2 className="headline-sm newsreader" style={{ marginTop: 2 }}>Ticket ID: <span style={{ color: 'var(--secondary-container)', fontFamily: 'monospace' }}>{result.ticket_id}</span></h2>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={copyTicket} style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', padding: '8px 18px', borderRadius: 4, cursor: 'pointer', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{copied ? 'check' : 'content_copy'}</span>
            {copied ? 'Copied!' : 'Copy ID'}
          </button>
          <button onClick={onReset} style={{ background: 'transparent', color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.3)', padding: '8px 18px', borderRadius: 4, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
            New Complaint
          </button>
        </div>
      </div>

      {/* ── Department highlight card ── */}
      <div style={{ background: '#fff', border: '1px solid var(--outline-variant)', borderTop: 'none', padding: '24px 32px', display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: '1 1 200px' }}>
          <p className="label-bold" style={{ color: 'var(--on-surface-variant)', marginBottom: 4, textTransform: 'uppercase', fontSize: 11 }}>Routed To</p>
          <p className="headline-sm newsreader" style={{ color: 'var(--primary)' }}>{routing.dept_name || 'Under Review'}</p>
        </div>
        {routing.dept_contact && (
          <div style={{ flex: '1 1 160px' }}>
            <p className="label-bold" style={{ color: 'var(--on-surface-variant)', marginBottom: 4, textTransform: 'uppercase', fontSize: 11 }}>Contact</p>
            <p style={{ fontWeight: 600, color: 'var(--secondary)', fontSize: 16 }}>📞 {routing.dept_contact}</p>
          </div>
        )}
        {routing.dept_portal && (
          <div style={{ flex: '1 1 220px' }}>
            <p className="label-bold" style={{ color: 'var(--on-surface-variant)', marginBottom: 4, textTransform: 'uppercase', fontSize: 11 }}>Official Portal</p>
            <a href={routing.dept_portal} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700, fontSize: 14, wordBreak: 'break-all', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>open_in_new</span>
              {routing.dept_portal}
            </a>
          </div>
        )}
        {routing.routing_confidence != null && (
          <div style={{ flex: '0 0 auto' }}>
            <p className="label-bold" style={{ color: 'var(--on-surface-variant)', marginBottom: 4, textTransform: 'uppercase', fontSize: 11 }}>Match</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 80, height: 8, background: '#e2e8f0', borderRadius: 999 }}>
                <div style={{ width: `${Math.round(routing.routing_confidence * 100)}%`, height: '100%', background: 'var(--on-tertiary-container)', borderRadius: 999 }} />
              </div>
              <span style={{ fontWeight: 700, color: 'var(--on-tertiary-container)', fontSize: 14 }}>{Math.round(routing.routing_confidence * 100)}%</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Details grid ── */}
      <div style={{ background: '#fff', border: '1px solid var(--outline-variant)', borderTop: 'none', padding: '24px 32px' }}>
        <h3 className="headline-sm newsreader" style={{ color: 'var(--primary)', marginBottom: 20 }}>AI Analysis Summary</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
          {fields.map(f => (
            <div key={f.label} style={{ background: 'var(--surface-container-low)', border: '1px solid var(--outline-variant)', borderRadius: 4, padding: '14px 16px' }}>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--on-surface-variant)', marginBottom: 6 }}>{f.label}</p>
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--on-surface)' }}>{f.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Completeness + Missing fields ── */}
      {(score != null || missingRequired.length > 0 || missingOptional.length > 0) && (
        <div style={{ background: '#fff', border: '1px solid var(--outline-variant)', borderTop: 'none', padding: '24px 32px', borderRadius: '0 0 8px 8px' }}>
          <h3 className="headline-sm newsreader" style={{ color: 'var(--primary)', marginBottom: 16 }}>Completeness Report</h3>

          {score != null && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--on-surface-variant)' }}>Completeness Score</span>
                <span style={{ fontWeight: 700, color: score >= 0.7 ? 'var(--on-tertiary-container)' : score >= 0.4 ? '#d97706' : 'var(--error)' }}>{Math.round(score * 100)}%</span>
              </div>
              <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999 }}>
                <div style={{ width: `${Math.round(score * 100)}%`, height: '100%', background: score >= 0.7 ? 'var(--on-tertiary-container)' : score >= 0.4 ? '#f59e0b' : 'var(--error)', borderRadius: 999, transition: 'width 0.6s' }} />
              </div>
            </div>
          )}

          {missingRequired.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--error)', marginBottom: 8 }}>⚠️ Missing Required Fields</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {missingRequired.map(f => (
                  <span key={f} style={{ background: 'var(--error-container)', color: 'var(--on-error-container)', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>{f}</span>
                ))}
              </div>
            </div>
          )}

          {missingOptional.length > 0 && (
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#d97706', marginBottom: 8 }}>ℹ️ Optional Fields Not Provided</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {missingOptional.map(f => (
                  <span key={f} style={{ background: '#fef3c7', color: '#92400e', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>{f}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}


/* ══════════════════════════════════════════════════════════════════════════════
   FILE COMPLAINT PAGE
══════════════════════════════════════════════════════════════════════════════ */
export default function FileComplaint() {
  const [form, setForm] = useState({ name: '', phone: '', email: '', text: '' })
  const [aiResult, setAiResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitResult, setSubmitResult] = useState(null)   // ← holds full API response

  const token = localStorage.getItem('token')

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  /* Live AI analysis while typing */
  const handleTextChange = async e => {
    const text = e.target.value
    setForm(f => ({ ...f, text }))
    if (text.length < 20) { setAiResult(null); return }
    try {
      const res = await fetch(`${API_BASE}/api/complaint/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text }),
      })
      if (res.ok) setAiResult(await res.json())
    } catch { /* silent — analysis is optional preview */ }
  }

  const handleSubmit = async e => {
    e.preventDefault()
    if (!token) { setError('⚠️ Please log in before submitting a complaint.'); return }
    if (!form.text.trim() || form.text.trim().length < 10) { setError('Please enter at least 10 characters.'); return }
    setLoading(true); setError(''); setSubmitResult(null)
    try {
      const res = await fetch(`${API_BASE}/api/complaint/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text: form.text, name_override: form.name || undefined, phone_override: form.phone || undefined }),
      })
      const data = await res.json()
      if (res.ok) {
        setSubmitResult(data)         // ← store full response to render panel
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
      } else {
        setError(`❌ ${data.detail || 'Submission failed.'}`)
      }
    } catch { setError('❌ Network error — is the backend running on port 8000?') }
    setLoading(false)
  }

  const handleReset = () => {
    setSubmitResult(null)
    setForm({ name: '', phone: '', email: '', text: '' })
    setAiResult(null)
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-shell">
      <TopNav />
      <div className="page-with-sidebar" style={{ flex: 1 }}>
        <Sidebar />
        <main className="main-content">
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>

            {/* Page header */}
            <div style={{ marginBottom: 40 }}>
              <h1 className="headline-md newsreader" style={{ color: 'var(--primary)', marginBottom: 8 }}>Submit New Grievance</h1>
              <p className="body-md" style={{ color: 'var(--on-surface-variant)', maxWidth: 640 }}>
                Ensure all details are accurate. Our AI system will analyze your submission in real-time to route it to the appropriate department for faster resolution.
              </p>
            </div>

            {/* ── Main 2-column layout ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32, alignItems: 'start' }}>

              {/* Left: form */}
              <div className="card">
                <div className="card-primary-bar" />
                <form onSubmit={handleSubmit} style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>

                  <div className="form-row">
                    <div>
                      <label className="form-label">Full Name</label>
                      <input className="form-input" name="name" value={form.name} onChange={handle} placeholder="As per official documents" />
                    </div>
                    <div>
                      <label className="form-label">Citizen ID / Aadhaar Number</label>
                      <input className="form-input" name="aadhaar" placeholder="XXXX-XXXX-XXXX" />
                    </div>
                  </div>

                  <div className="form-row">
                    <div>
                      <label className="form-label">Contact Number</label>
                      <div style={{ display: 'flex' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0 12px', background: 'var(--surface-container)', border: '1px solid var(--outline-variant)', borderRight: 'none', borderRadius: '2px 0 0 2px', color: 'var(--on-surface-variant)', fontSize: 14 }}>+91</span>
                        <input className="form-input" name="phone" value={form.phone} onChange={handle} style={{ borderRadius: '0 2px 2px 0' }} type="tel" />
                      </div>
                    </div>
                    <div>
                      <label className="form-label">Email Address</label>
                      <input className="form-input" name="email" value={form.email} onChange={handle} placeholder="example@domain.com" type="email" />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 6 }}>
                      <label className="form-label" style={{ margin: 0 }}>Detailed Grievance</label>
                      <span className="caption" style={{ color: 'var(--on-surface-variant)' }}>{form.text.length} / 2000 chars</span>
                    </div>
                    <textarea
                      className="form-input"
                      name="text"
                      value={form.text}
                      onChange={handleTextChange}
                      rows={8}
                      style={{ resize: 'none' }}
                      placeholder="Please provide a comprehensive description of the issue including dates, locations, and personnel involved if applicable..."
                    />
                  </div>

                  <div>
                    <label className="form-label">Supporting Documents (Optional)</label>
                    <div className="file-drop">
                      <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--outline)', display: 'block', marginBottom: 8 }}>upload_file</span>
                      <p className="body-md">Drag and drop files here, or <span style={{ color: 'var(--primary)', fontWeight: 700 }}>browse</span></p>
                      <p className="caption" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>PDF, JPG, PNG up to 10MB</p>
                    </div>
                  </div>

                  {error && (
                    <div style={{ padding: '12px 16px', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 4, fontSize: 14, color: '#dc2626' }}>
                      {error}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
                    <button type="button" style={{ padding: '12px 24px', border: '1px solid var(--primary)', color: 'var(--primary)', background: 'none', fontWeight: 700, fontSize: 13, letterSpacing: '0.05em', cursor: 'pointer', borderRadius: 2, textTransform: 'uppercase' }}>
                      Save Draft
                    </button>
                    <button type="submit" className="btn-primary" disabled={loading} style={{ padding: '12px 40px', fontSize: 13, opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
                      {loading ? '⏳ Processing...' : 'SUBMIT OFFICIAL COMPLAINT'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Right: AI insight + guidelines */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                {/* AI card */}
                <div className="ai-card">
                  <span className="material-symbols-outlined fill-1 ai-card__bg-icon">psychology</span>
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                      <span className="material-symbols-outlined" style={{ color: 'var(--tertiary-fixed)' }}>smart_toy</span>
                      <h3 className="headline-sm newsreader">AI Analysis</h3>
                    </div>
                    <div className="ai-card__field">
                      <div className="ai-card__field-label">Language Detected</div>
                      <div className="label-bold">{aiResult?.language || 'Start typing to analyze…'}</div>
                    </div>
                    <div className="ai-card__field">
                      <div className="ai-card__field-label">Proposed Department</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="label-bold">{aiResult?.dept_name || 'Public Works Department'}</span>
                        {aiResult?.routing_confidence && (
                          <span style={{ background: 'var(--tertiary-fixed)', color: 'var(--on-tertiary-fixed)', fontSize: 10, padding: '2px 6px', borderRadius: 999, fontWeight: 700 }}>
                            {Math.round(aiResult.routing_confidence * 100)}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="ai-card__field">
                      <div className="ai-card__field-label">Estimated Resolution Time</div>
                      <div className="label-bold">12 – 15 Working Days</div>
                    </div>
                  </div>
                </div>

                {/* Guidelines */}
                <div className="card">
                  <div className="card-orange-bar" />
                  <div style={{ padding: 24 }}>
                    <h3 className="headline-sm newsreader" style={{ color: 'var(--primary)', marginBottom: 16 }}>Submission Guidelines</h3>
                    <ul style={{ display: 'flex', flexDirection: 'column', gap: 16, listStyle: 'none' }}>
                      {[
                        { title: 'Accuracy', desc: 'Ensure IDs and dates are correct to prevent administrative delays.' },
                        { title: 'Language', desc: 'You may submit in any of the 22 scheduled languages.' },
                        { title: 'Privacy',  desc: 'Your data is protected under the National Data Governance Policy.' },
                      ].map(g => (
                        <li key={g.title} style={{ display: 'flex', gap: 12 }}>
                          <span className="material-symbols-outlined fill-1" style={{ color: 'var(--secondary-container)', fontSize: 20, flexShrink: 0 }}>check_circle</span>
                          <p className="body-md" style={{ color: 'var(--on-surface-variant)' }}>
                            <strong style={{ color: 'var(--on-surface)' }}>{g.title}:</strong> {g.desc}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Result panel appears here after submission ── */}
            {submitResult && (
              <SubmitResultPanel result={submitResult} onReset={handleReset} />
            )}

          </div>
        </main>
      </div>
      <Footer />
    </div>
  )
}
