import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'

export default function AdminReports() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState({ from: '', to: '' })

  const fetchReport = () => {
    setLoading(true)
    const q = range.from && range.to ? `?from=${range.from}&to=${range.to}` : ''
    api.get(`/reports/overview${q}`).then(({ data }) => setData(data.data)).finally(() => setLoading(false))
  }
  useEffect(() => { fetchReport() }, [])

  if (loading || !data) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} /></div>

  const { bookings, revenue, topSchools, monthlyRevenue } = data

  const StatCard = ({ label, value, color, bg }) => (
    <div className="stat-card"><div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div><div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 4 }}>{label}</div></div>
  )

  return (
    <div className="animate-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><div className="page-title">Reports & Analytics</div><div className="page-subtitle">Booking and revenue performance overview</div></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="date" className="form-input" style={{ width: 150 }} value={range.from} onChange={e => setRange(r => ({ ...r, from: e.target.value }))} />
          <input type="date" className="form-input" style={{ width: 150 }} value={range.to} onChange={e => setRange(r => ({ ...r, to: e.target.value }))} />
          <button className="btn btn-secondary btn-sm" onClick={fetchReport}>Apply</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 24 }}>
        <StatCard label="Total Bookings" value={bookings.total} color="var(--sky-500)" />
        <StatCard label="Pending" value={bookings.pending} color="var(--amber-500)" />
        <StatCard label="Completed" value={bookings.completed} color="var(--emerald-600)" />
        <StatCard label="Rejected" value={bookings.rejected} color="var(--rose-500)" />
        <StatCard label="Total Revenue" value={formatCurrency(revenue.total_revenue)} color="var(--emerald-700)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card" style={{ padding: '20px 24px' }}>
          <div className="section-title" style={{ marginBottom: 14 }}>Monthly Revenue (6 months)</div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--slate-100)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={v => formatCurrency(v)} />
              <Line type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ padding: '20px 24px' }}>
          <div className="section-title" style={{ marginBottom: 14 }}>Top Schools by Bookings</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={topSchools} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--slate-100)" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={110} />
              <Tooltip />
              <Bar dataKey="booking_count" fill="#0ea5e9" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}