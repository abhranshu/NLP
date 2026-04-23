import { useState } from 'react'

const API_BASE = 'http://localhost:8000'

export default function LoginModal({ onClose, onLogin }) {
  const [tab, setTab] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({ email: '', password: '', name: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    setError(''); setSuccess(''); setLoading(true)
    const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register'
    const body = tab === 'login'
      ? { email: form.email, password: form.password }
      : { email: form.email, password: form.password, name: form.name }
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.detail || 'Something went wrong.'); setLoading(false); return }
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('user_id', data.user_id)
      localStorage.setItem('user_email', form.email)
      if (form.name) localStorage.setItem('user_name', form.name)
      setSuccess(tab === 'register' ? 'Account created! Logging you in…' : 'Logged in successfully!')
      setTimeout(() => { onLogin(data); onClose() }, 800)
    } catch { setError('Network error — is the backend running on port 8000?') }
    setLoading(false)
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {/* Modal */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            background: '#fff', borderRadius: 8, width: '100%', maxWidth: 440,
            boxShadow: '0 24px 60px rgba(0,0,0,0.25)', overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div style={{ background: 'var(--primary)', color: '#fff', padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontFamily: 'Newsreader, serif', fontSize: 22, fontWeight: 700, margin: 0 }}>GrievanceAI</h2>
              <p style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>Official Government Portal</p>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 24, lineHeight: 1 }}>×</button>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0' }}>
            {['login', 'register'].map(t => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(''); setSuccess('') }}
                style={{
                  flex: 1, padding: '14px', border: 'none', background: 'none',
                  cursor: 'pointer', fontWeight: 700, fontSize: 14, letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: tab === t ? 'var(--primary)' : '#94a3b8',
                  borderBottom: tab === t ? '2px solid var(--primary)' : '2px solid transparent',
                  transition: 'all 0.2s',
                }}
              >
                {t === 'login' ? 'Login' : 'Register'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={submit} style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {tab === 'register' && (
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6, color: 'var(--on-surface)' }}>Full Name</label>
                <input
                  name="name" value={form.name} onChange={handle} required
                  placeholder="Your full name"
                  style={{ width: '100%', padding: '11px 14px', border: '1px solid var(--outline-variant)', borderRadius: 4, fontSize: 15, fontFamily: 'Public Sans, sans-serif', boxSizing: 'border-box' }}
                />
              </div>
            )}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6, color: 'var(--on-surface)' }}>Email Address</label>
              <input
                name="email" type="email" value={form.email} onChange={handle} required
                placeholder="example@domain.com"
                style={{ width: '100%', padding: '11px 14px', border: '1px solid var(--outline-variant)', borderRadius: 4, fontSize: 15, fontFamily: 'Public Sans, sans-serif', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6, color: 'var(--on-surface)' }}>Password</label>
              <input
                name="password" type="password" value={form.password} onChange={handle} required
                placeholder="••••••••"
                style={{ width: '100%', padding: '11px 14px', border: '1px solid var(--outline-variant)', borderRadius: 4, fontSize: 15, fontFamily: 'Public Sans, sans-serif', boxSizing: 'border-box' }}
              />
            </div>

            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 4, padding: '10px 14px', fontSize: 13, color: '#dc2626' }}>
                ❌ {error}
              </div>
            )}
            {success && (
              <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 4, padding: '10px 14px', fontSize: 13, color: '#16a34a' }}>
                ✅ {success}
              </div>
            )}

            <button
              type="submit" disabled={loading}
              style={{
                width: '100%', padding: '13px', background: loading ? '#94a3b8' : 'var(--primary)',
                color: '#fff', border: 'none', borderRadius: 4, fontFamily: 'Public Sans, sans-serif',
                fontSize: 14, fontWeight: 700, letterSpacing: '0.05em', cursor: loading ? 'not-allowed' : 'pointer',
                textTransform: 'uppercase', transition: 'background 0.2s', marginTop: 4,
              }}
            >
              {loading ? 'Please wait…' : tab === 'login' ? 'Login to Portal' : 'Create Account'}
            </button>

            <p style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>
              {tab === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => { setTab(tab === 'login' ? 'register' : 'login'); setError(''); setSuccess('') }}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', fontSize: 12 }}
              >
                {tab === 'login' ? 'Register here' : 'Login here'}
              </button>
            </p>
          </form>
        </div>
      </div>
    </>
  )
}
