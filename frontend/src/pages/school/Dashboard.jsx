import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FiCalendar, FiClock, FiCheckCircle, FiArrowRight, FiPlusCircle } from 'react-icons/fi'
import api from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { formatDate, formatTime, formatCurrency, statusColor } from '../../utils/helpers'

export default function SchoolDashboard() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/bookings?limit=10').then(({ data }) => setBookings(data.data || [])).finally(() => setLoading(false))
  }, [])

  const stats = {
    pending: bookings.filter(b => b.status === 'pending').length,
    approved: bookings.filter(b => b.status === 'approved').length,
    completed: bookings.filter(b => b.status === 'completed').length,
  }

  const StatCard = ({ icon: Icon, label, value, color, bg }) => (
    <div className="stat-card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 800 }}>{value}</div>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>{label}</div>
      </div>
    </div>
  )

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} /></div>

  return (
    <div className="animate-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="page-title">Welcome, {user?.school_name || user?.name}</div>
          <div className="page-subtitle">Track and manage your playground bookings</div>
        </div>
        <Link to="/school/slots" className="btn btn-primary btn-sm"><FiPlusCircle size={14} /> Book a Slot</Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        <StatCard icon={FiClock} label="Pending Requests" value={stats.pending} color="var(--amber-500)" bg="var(--amber-50)" />
        <StatCard icon={FiCheckCircle} label="Approved" value={stats.approved} color="var(--emerald-500)" bg="var(--emerald-50)" />
        <StatCard icon={FiCalendar} label="Completed" value={stats.completed} color="var(--sky-500)" bg="var(--sky-50)" />
      </div>

      {!user?.is_verified && (
        <div className="alert alert-warning" style={{ marginBottom: 20 }}>
          Your school is pending verification by the Anna Gem School office. You can still browse slots and submit booking requests.
        </div>
      )}

      <div className="card" style={{ padding: '20px 0' }}>
        <div className="section-header" style={{ padding: '0 20px', marginBottom: 8 }}>
          <div className="section-title">Recent Bookings</div>
          <Link to="/school/bookings" style={{ fontSize: 12, color: 'var(--emerald-600)', textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
            View all <FiArrowRight size={12} />
          </Link>
        </div>
        {bookings.length === 0 ? (
          <div className="empty-state" style={{ padding: 30 }}>
            <FiCalendar size={32} />
            <h3>No bookings yet</h3>
            <p>Browse available slots to make your first booking</p>
          </div>
        ) : bookings.map(b => (
          <Link key={b.id} to={`/school/bookings/${b.id}`} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', textDecoration: 'none', borderBottom: '1px solid var(--slate-100)' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{formatDate(b.date)} · {formatTime(b.start_time)}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)', marginTop: 1 }}>{b.booking_number} · {formatCurrency(b.amount)}</div>
            </div>
            <span className={`badge ${statusColor(b.status)}`}>{b.status}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}