import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FiBookOpen, FiDollarSign, FiUsers, FiCalendar, FiClock, FiCheckCircle, FiTrendingUp, FiArrowRight } from 'react-icons/fi'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../../utils/api'
import { formatCurrency, formatDate, formatTime, statusColor } from '../../utils/helpers'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [recentBookings, setRecentBookings] = useState([])
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [bookRes, payRes] = await Promise.all([
          api.get('/bookings?limit=5'),
          api.get('/payments?limit=100'),
        ])
        const bookings = bookRes.data.data || []
        const payments = payRes.data.data || []

        setRecentBookings(bookings.slice(0, 5))

        // Build stats
        const pending = bookings.filter(b => b.status === 'pending').length
        const approved = bookings.filter(b => b.status === 'approved').length
        const revenue = payments.filter(p => p.status === 'verified').reduce((s, p) => s + parseFloat(p.amount || 0), 0)
        setStats({ total: bookRes.data.pagination?.total || bookings.length, pending, approved, revenue })

        // Chart: last 7 days bookings
        const days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(); d.setDate(d.getDate() - (6 - i))
          return { date: d.toISOString().split('T')[0], label: d.toLocaleDateString('en-IN', { weekday: 'short' }), bookings: 0, revenue: 0 }
        })
        payments.filter(p => p.status === 'verified').forEach(p => {
          const idx = days.findIndex(d => d.date === p.slot_date)
          if (idx >= 0) { days[idx].revenue += parseFloat(p.amount || 0) }
        })
        setChartData(days)
      } finally { setLoading(false) }
    }
    fetchAll()
  }, [])

  const StatCard = ({ icon: Icon, label, value, color, bg, sub }) => (
    <div className="stat-card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  )

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
    </div>
  )

  return (
    <div className="animate-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Welcome back — here's what's happening today</div>
        </div>
        <Link to="/admin/slots" className="btn btn-primary btn-sm">
          <FiCalendar size={14} /> Manage Slots
        </Link>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        <StatCard icon={FiBookOpen} label="Total Bookings" value={stats?.total || 0} color="var(--sky-500)" bg="var(--sky-50)" />
        <StatCard icon={FiClock} label="Pending Approval" value={stats?.pending || 0} color="var(--amber-500)" bg="var(--amber-50)" sub="Needs your review" />
        <StatCard icon={FiCheckCircle} label="Approved" value={stats?.approved || 0} color="var(--emerald-500)" bg="var(--emerald-50)" />
        <StatCard icon={FiDollarSign} label="Revenue Verified" value={formatCurrency(stats?.revenue || 0)} color="var(--emerald-600)" bg="var(--emerald-50)" />
      </div>

      {/* Chart + Recent */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20 }}>
        {/* Revenue chart */}
        <div className="card" style={{ padding: '20px 24px' }}>
          <div className="section-header">
            <div className="section-title">Revenue (Last 7 Days)</div>
            <FiTrendingUp size={16} color="var(--emerald-500)" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--slate-100)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
              <Tooltip formatter={v => [formatCurrency(v), 'Revenue']} contentStyle={{ border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2.5} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Bookings */}
        <div className="card" style={{ padding: '20px 0' }}>
          <div className="section-header" style={{ padding: '0 20px', marginBottom: 8 }}>
            <div className="section-title">Recent Bookings</div>
            <Link to="/admin/bookings" style={{ fontSize: 12, color: 'var(--emerald-600)', textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <FiArrowRight size={12} />
            </Link>
          </div>
          <div>
            {recentBookings.length === 0 ? (
              <div className="empty-state" style={{ padding: 30 }}>No bookings yet</div>
            ) : recentBookings.map(b => (
              <Link key={b.id} to={`/admin/bookings/${b.id}`} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', textDecoration: 'none', borderBottom: '1px solid var(--slate-100)', transition: 'background 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--slate-50)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.school_name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)', marginTop: 1 }}>
                    {formatDate(b.date)} · {formatTime(b.start_time)}
                  </div>
                </div>
                <span className={`badge ${statusColor(b.status)}`}>{b.status}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginTop: 20 }}>
        {[
          { label: 'Review Pending', to: '/admin/bookings?status=pending', color: 'var(--amber-500)', bg: 'var(--amber-50)' },
          { label: 'Verify Payments', to: '/admin/payments?status=pending', color: 'var(--sky-500)', bg: 'var(--sky-50)' },
          { label: 'Create Slots', to: '/admin/slots', color: 'var(--emerald-600)', bg: 'var(--emerald-50)' },
          { label: 'View Reports', to: '/admin/reports', color: 'var(--slate-600)', bg: 'var(--slate-50)' },
        ].map(q => (
          <Link key={q.label} to={q.to} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: q.bg, borderRadius: 'var(--radius-md)', border: `1px solid ${q.bg}`, textDecoration: 'none', color: q.color, fontWeight: 700, fontSize: 13, transition: 'transform 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = ''}>
            {q.label}
            <FiArrowRight size={14} />
          </Link>
        ))}
      </div>
    </div>
  )
}