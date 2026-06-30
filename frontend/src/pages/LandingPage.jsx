import { Link } from 'react-router-dom'
import { FiCalendar, FiCheckCircle, FiClock, FiMapPin, FiArrowRight, FiStar } from 'react-icons/fi'

export default function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 50%, #f0f9ff 100%)' }}>
      {/* Header */}
      <header style={{
        background: 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        padding: '0 40px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 68,
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'var(--emerald-600)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <FiMapPin size={18} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.2 }}>Anna Gem School</div>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 500 }}>Playground Booking</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link to="/login" className="btn btn-secondary btn-sm">Sign In</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Book a Slot</Link>
        </div>
      </header>

      {/* Hero */}
      <section style={{ padding: '80px 40px 60px', textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          background: 'var(--emerald-50)', border: '1px solid var(--emerald-200)',
          padding: '6px 16px', borderRadius: 'var(--radius-full)',
          fontSize: 12, fontWeight: 600, color: 'var(--emerald-700)',
          marginBottom: 24,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--emerald-500)', animation: 'pulse-green 2s infinite' }} />
          Slots available now
        </div>

        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(36px,6vw,58px)', lineHeight: 1.15, marginBottom: 20, color: 'var(--slate-900)' }}>
          Book Our Premium<br />
          <span style={{ color: 'var(--emerald-600)' }}>Playground</span> for Your School
        </h1>

        <p style={{ fontSize: 17, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 36, maxWidth: 560, margin: '0 auto 36px' }}>
          Anna Gem School's well-maintained playground is available for external schools.
          Choose your date & time, submit your request, and we'll confirm within 24 hours.
        </p>

        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary btn-lg" style={{ gap: 10 }}>
            Register & Book <FiArrowRight />
          </Link>
          <Link to="/login" className="btn btn-secondary btn-lg">
            Already registered? Sign in
          </Link>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '40px 40px 80px', maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
          {[
            { icon: FiCalendar, color: 'var(--emerald-500)', bg: 'var(--emerald-50)', title: 'Choose Your Slot', desc: 'Browse available dates and time slots in real time with instant availability.' },
            { icon: FiCheckCircle, color: 'var(--sky-500)', bg: 'var(--sky-50)', title: 'Quick Approval', desc: 'Our office reviews and confirms bookings within 24 hours with email notification.' },
            { icon: FiClock, color: 'var(--amber-500)', bg: 'var(--amber-50)', title: 'Flexible Timings', desc: 'Morning, afternoon and evening slots available on all days of the week.' },
            { icon: FiStar, color: 'var(--rose-500)', bg: 'var(--rose-50)', title: 'Instant Receipt', desc: 'Download your official payment receipt immediately after payment verification.' },
          ].map(({ icon: Icon, color, bg, title, desc }) => (
            <div key={title} className="card" style={{ padding: 24 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: bg, display: 'flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: 14,
              }}>
                <Icon size={20} color={color} />
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>{title}</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section style={{ padding: '0 40px 80px' }}>
        <div style={{
          background: 'var(--emerald-700)',
          borderRadius: 'var(--radius-xl)',
          padding: '40px 48px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 24,
          maxWidth: 1000,
          margin: '0 auto',
        }}>
          <div>
            <h2 style={{ color: 'white', fontSize: 24, fontWeight: 800, marginBottom: 6 }}>Ready to book the playground?</h2>
            <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14 }}>Create a free account in under 2 minutes and submit your first booking request.</p>
          </div>
          <Link to="/register" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'white', color: 'var(--emerald-700)',
            padding: '12px 28px', borderRadius: 'var(--radius)',
            fontWeight: 700, fontSize: 15, textDecoration: 'none',
            whiteSpace: 'nowrap',
            transition: 'transform var(--transition)',
          }} onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
             onMouseLeave={e => e.currentTarget.style.transform = ''}>
            Get Started Free <FiArrowRight />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px 40px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 12 }}>
        © {new Date().getFullYear()} Anna Gem School — Playground Booking Portal
      </footer>
    </div>
  )
}