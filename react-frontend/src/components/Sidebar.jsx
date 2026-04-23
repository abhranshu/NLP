import { Link, useLocation } from 'react-router-dom'

const links = [
  { icon: 'dashboard', label: 'Dashboard', to: '/my-portal' },
  { icon: 'add_box', label: 'Submit Grievance', to: '/file-complaint', fill: true },
  { icon: 'history', label: 'My History', to: '#' },
  { icon: 'contact_support', label: 'Help Desk', to: '#' },
]

export default function Sidebar() {
  const { pathname } = useLocation()
  return (
    <aside className="sidebar">
      <div className="sidebar__header">
        <h2>National Portal</h2>
        <p>Government of India</p>
      </div>
      <nav className="sidebar__nav">
        {links.map(l => (
          <Link
            key={l.label}
            to={l.to}
            className={`sidebar__link${pathname === l.to ? ' active' : ''}`}
          >
            <span className={`material-symbols-outlined${l.fill ? ' fill-1' : ''}`}>
              {l.icon}
            </span>
            <span>{l.label}</span>
          </Link>
        ))}
      </nav>
      <div className="sidebar__footer">
        <Link to="/file-complaint">
          <button className="sidebar__cta">
            <span className="material-symbols-outlined">add</span>
            New Grievance
          </button>
        </Link>
      </div>
    </aside>
  )
}
