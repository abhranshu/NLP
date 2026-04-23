import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import LoginModal from './LoginModal'

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'Track Status', to: '/track-status' },
  { label: 'Departments', to: '#' },
  { label: 'FAQ', to: '#' },
]

export default function TopNav() {
  const { pathname } = useLocation()
  const [showModal, setShowModal] = useState(false)
  const [user, setUser] = useState(null)

  // Read login state from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('token')
    const email = localStorage.getItem('user_email')
    const name = localStorage.getItem('user_name')
    if (token && email) setUser({ email, name })
  }, [])

  const handleLogin = (data) => {
    const email = localStorage.getItem('user_email')
    const name = localStorage.getItem('user_name')
    setUser({ email, name })
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user_id')
    localStorage.removeItem('user_email')
    localStorage.removeItem('user_name')
    setUser(null)
  }

  const displayName = user?.name || user?.email?.split('@')[0] || 'User'
  const initials = displayName.slice(0, 2).toUpperCase()

  return (
    <>
      <header className="top-nav">
        <div className="top-nav__inner">
          <Link to="/" className="top-nav__logo">GrievanceAI</Link>

          <nav className="top-nav__links" style={{ display: 'flex' }}>
            {navLinks.map(l => (
              <Link key={l.label} to={l.to} className={pathname === l.to ? 'active' : ''}>
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="top-nav__actions">
            <button className="btn-icon">
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>language</span>
            </button>
            <button className="btn-icon">
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>settings</span>
            </button>

            {user ? (
              /* Logged-in state */
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Link to="/my-portal" style={{ textDecoration: 'none' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px',
                    background: 'var(--primary-fixed)', borderRadius: 999, cursor: 'pointer',
                  }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%', background: 'var(--primary)',
                      color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700,
                    }}>
                      {initials}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {displayName}
                    </span>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="btn-icon"
                  title="Logout"
                  style={{ color: 'var(--error)' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>logout</span>
                </button>
              </div>
            ) : (
              /* Logged-out state */
              <button
                className="btn-primary"
                onClick={() => setShowModal(true)}
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {showModal && (
        <LoginModal
          onClose={() => setShowModal(false)}
          onLogin={handleLogin}
        />
      )}
    </>
  )
}
