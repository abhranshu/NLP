import { Link } from 'react-router-dom'
import TopNav from '../components/TopNav'
import Footer from '../components/Footer'

const depts = [
  { icon: 'train', label: 'Railways', color: 'var(--primary)' },
  { icon: 'payments', label: 'Finance', color: 'var(--secondary)' },
  { icon: 'health_and_safety', label: 'Health', color: 'var(--on-tertiary-container)' },
  { icon: 'school', label: 'Education', color: 'var(--primary)' },
  { icon: 'agriculture', label: 'Agriculture', color: 'var(--secondary)' },
  { icon: 'shield', label: 'Defense', color: 'var(--on-tertiary-container)' },
]

export default function Home() {
  return (
    <div className="app-shell">
      <TopNav />

      <main style={{ flex: 1 }}>
        {/* ── Hero ── */}
        <section className="container" style={{ padding: '64px 24px 48px', display: 'flex', gap: 48, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', gap: 32 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 12px', borderRadius: 999, background: 'var(--primary-fixed)', color: 'var(--on-primary-fixed)', fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', width: 'fit-content' }}>
              <span className="material-symbols-outlined fill-1" style={{ fontSize: 16, marginRight: 6 }}>verified</span>
              OFFICIAL GOVERNMENT PORTAL
            </div>
            <h1 className="display-lg newsreader" style={{ color: 'var(--primary)', lineHeight: 1.15 }}>
              Ensuring Dignity through{' '}
              <span style={{ color: 'var(--secondary)' }}>Digital Redressal.</span>
            </h1>
            <p className="body-lg" style={{ color: 'var(--on-surface-variant)', maxWidth: 520 }}>
              Experience the next generation of public service. GrievanceAI uses advanced intelligence to ensure your concerns reach the right desk instantly, promoting transparency and accountability across all ministries.
            </p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <Link to="/file-complaint">
                <button className="btn-primary-lg">
                  File a Complaint
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              </Link>
              <button className="btn-outline">How it Works</button>
            </div>
          </div>

          <div style={{ flex: '1 1 340px', position: 'relative' }}>
            <div style={{ position: 'absolute', top: -16, left: -16, width: 96, height: 96, background: 'var(--secondary-container)', opacity: 0.2, borderRadius: '50%', filter: 'blur(24px)' }} />
            <div style={{ background: '#fff', borderRadius: 8, border: '1px solid var(--outline-variant)', padding: 16, boxShadow: '0 12px 40px rgba(0,0,0,0.12)', position: 'relative' }}>
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDHCAeeN0b0hOCNlXlKpDt5l5ilIGBqrNNcIvEKjfRvzfVXOh_HsZN01O4AG7kOE45TSHpSfYp34xYPRfWYzA3h6QHvtfOLtS24EXgg5gJ5C_737cOhCyh9udFIya9xnlGxG47_tIUqIdkxE5FXi3zrsTSQ2Hz2HZgQVXfKJnb7shwP-F2OewNNtF3rhOleS0gbvJqSRVSgs7qA--67Q-fUry87c7Rt_5r7ayrwNRxTTUHA4IrZiVQqL2AVwZsTgFipa4DeI6ig3Lw"
                alt="Prime Minister"
                style={{ width: '100%', borderRadius: 6 }}
              />
              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <p className="headline-sm newsreader" style={{ color: 'var(--primary)', fontStyle: 'italic' }}>"Minimum Government, Maximum Governance"</p>
                <p className="caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 4 }}>— National Vision 2024</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Stats ── */}
        <section className="container" style={{ padding: '0 24px 48px' }}>
          <div className="stat-banner">
            <div className="stat-banner__grid">
              <div className="stat-banner__item">
                <div className="stat-banner__value" style={{ color: 'var(--primary)' }}>1.2M+</div>
                <div className="stat-banner__label">Grievances Filed</div>
              </div>
              <div className="stat-banner__item">
                <div className="stat-banner__value" style={{ color: 'var(--on-tertiary-container)' }}>98.4%</div>
                <div className="stat-banner__label">Resolution Rate</div>
              </div>
              <div className="stat-banner__item">
                <div className="stat-banner__value" style={{ color: 'var(--secondary)' }}>24h</div>
                <div className="stat-banner__label">Avg. Response Time</div>
              </div>
              <div className="stat-banner__item">
                <div className="stat-banner__value" style={{ color: 'var(--primary)' }}>75+</div>
                <div className="stat-banner__label">Ministries Integrated</div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Smart Routing ── */}
        <section className="container" style={{ padding: '32px 24px 64px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 48, flexWrap: 'wrap', gap: 16 }}>
            <div>
              <h2 className="headline-md newsreader" style={{ color: 'var(--primary)', marginBottom: 12 }}>Smart Department Routing</h2>
              <p className="body-md" style={{ color: 'var(--on-surface-variant)', maxWidth: 600 }}>
                Our AI engine automatically categorizes and routes your grievances to the relevant jurisdictional authority for faster processing.
              </p>
            </div>
            <a href="#" style={{ color: 'var(--primary)', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
              View All Departments <span className="material-symbols-outlined" style={{ fontSize: 18 }}>open_in_new</span>
            </a>
          </div>
          <div className="dept-grid">
            {depts.map(d => (
              <div key={d.label} className="dept-card" style={{ borderTopColor: d.color }}>
                <div className="dept-card__icon">
                  <span className="material-symbols-outlined" style={{ color: d.color }}>{d.icon}</span>
                </div>
                <p className="label-bold" style={{ color: 'var(--primary)' }}>{d.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── How it Works ── */}
        <section className="official-watermark" style={{ padding: '64px 24px' }}>
          <div className="container">
            <h2 className="headline-md newsreader" style={{ color: 'var(--primary)', textAlign: 'center', marginBottom: 64 }}>Three Simple Steps to Resolution</h2>
            <div className="steps-grid">
              {[
                { num: 1, title: 'Submit Details', desc: 'Log in using Aadhaar or Mobile and describe your grievance clearly with supporting documents.', icon: 'edit_document' },
                { num: 2, title: 'AI Processing', desc: 'Our system analyzes the intent and urgency, then routes it to the designated officer immediately.', icon: 'psychology' },
                { num: 3, title: 'Track & Resolve', desc: 'Receive real-time updates via SMS and WhatsApp until your grievance is marked as closed.', icon: 'task_alt' },
              ].map(s => (
                <div key={s.num} className="step">
                  <div className="step__num">{s.num}</div>
                  <div>
                    <h3 className="headline-sm newsreader" style={{ color: 'var(--primary)', marginBottom: 8 }}>{s.title}</h3>
                    <p className="body-md" style={{ color: 'var(--on-surface-variant)' }}>{s.desc}</p>
                  </div>
                  <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--primary-fixed-dim)' }}>{s.icon}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Trust Section ── */}
        <section className="container" style={{ padding: '64px 24px' }}>
          <div className="trust-section">
            <div className="trust-left">
              <h2 className="display-lg newsreader" style={{ marginBottom: 24 }}>Built on Foundation of Trust</h2>
              <p className="body-lg" style={{ color: 'var(--primary-fixed-dim)', marginBottom: 32 }}>
                The GrievanceAI portal is monitored by the Prime Minister's Office (PMO) to ensure that no citizen's voice goes unheard. Every submission is assigned a unique tracking ID protected by government-grade encryption.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                {[
                  { icon: 'security', title: 'Data Privacy', desc: 'End-to-end encrypted Aadhaar vault.' },
                  { icon: 'gavel', title: 'Legal Validity', desc: 'Resolutions are legally binding documents.' },
                ].map(f => (
                  <div key={f.title} className="trust-feature">
                    <span className="material-symbols-outlined fill-1" style={{ color: 'var(--secondary-container)', fontSize: 28 }}>{f.icon}</span>
                    <div>
                      <p className="label-bold">{f.title}</p>
                      <p className="caption" style={{ color: 'var(--primary-fixed-dim)', marginTop: 4 }}>{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="trust-right">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCymiYF9ALObwpkk4tUQf9IRiw5zdJek5gNJoTbmdeemvewsY2HFVhU-5j7cHUBG8qbSG1wnPtEPclj4LIEkzhFpeX5G8YmNBEgtV7zF1vFJos2egAVa9nG9oprHTUEdThY8L8xZY50IvlTlEVcVsJi9-_kT4k-rHR4PwtQDO1CBFPsxjlKWBj-OU2p8W97XgFpsaOROXRSpQ9G2YyZaR7r6hr5gTGxIJSWvd7OUb1YJzVh6TpM3ChbHbkunyjaWHXsh1MsQOa51Pk"
                alt="National Emblem"
                style={{ width: 120, marginBottom: 24, filter: 'grayscale(1)', opacity: 0.75 }}
              />
              <h3 className="headline-sm newsreader" style={{ color: 'var(--primary)' }}>Department of Administrative Reforms and Public Grievances</h3>
              <p className="caption" style={{ color: 'var(--on-surface-variant)', marginTop: 16 }}>Ministry of Personnel, Public Grievances &amp; Pensions</p>
              <hr style={{ width: '100%', margin: '24px 0', borderColor: 'var(--outline)' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
                {['Annual Report 2023-24', "Citizen's Charter"].map(label => (
                  <button key={label} style={{ background: '#fff', border: '1px solid var(--outline)', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', width: '100%' }}>
                    <span className="label-bold">{label}</span>
                    <span className="material-symbols-outlined">download</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
