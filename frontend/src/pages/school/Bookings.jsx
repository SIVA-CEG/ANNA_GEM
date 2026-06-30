import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { FiEye, FiXCircle } from 'react-icons/fi'
import api from '../../utils/api'
import { formatDate, formatTime, formatCurrency, statusColor } from '../../utils/helpers'
import toast from 'react-hot-toast'

const STATUSES = ['', 'pending', 'approved', 'rejected', 'cancelled', 'completed']

export default function SchoolBookings() {
  const [bookings, setBookings] = useState([])
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    try {
      const q = status ? `?status=${status}` : ''
      const { data } = await api.get(`/bookings${q}`)
      setBookings(data.data || [])
    } finally { setLoading(false) }
  }, [status])

  useEffect(() => { fetchBookings() }, [fetchBookings])

  const cancel = async (id) => {
    if (!confirm('Cancel this booking request?')) return
    try {
      await api.put(`/bookings/${id}/cancel`)
      toast.success('Booking cancelled')
      fetchBookings()
    } catch { toast.error('Failed to cancel') }
  }

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-title">My Bookings</div>
        <div className="page-subtitle">Track the status of all your booking requests</div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <select className="form-input" style={{ width: 180 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.filter(Boolean).map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr><th>Booking #</th><th>Date & Time</th><th>Purpose</th><th>Amount</th><th>Payment</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: 'auto', width: 24, height: 24, borderWidth: 2 }} /></td></tr>
            ) : bookings.length === 0 ? (
              <tr><td colSpan={7}><div className="empty-state" style={{ padding: '40px 0' }}>No bookings found</div></td></tr>
            ) : bookings.map(b => (
              <tr key={b.id}>
                <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: 'var(--emerald-700)' }}>{b.booking_number}</span></td>
                <td><div style={{ fontWeight: 600, fontSize: 13 }}>{formatDate(b.date)}</div><div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{formatTime(b.start_time)} – {formatTime(b.end_time)}</div></td>
                <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>{b.purpose || '—'}</td>
                <td style={{ fontWeight: 700 }}>{formatCurrency(b.amount)}</td>
                <td><span className={`badge ${statusColor(b.payment_status || 'pending')}`}>{b.payment_status || 'unpaid'}</span></td>
                <td><span className={`badge ${statusColor(b.status)}`}>{b.status}</span></td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <Link to={`/school/bookings/${b.id}`} className="btn btn-ghost btn-icon" style={{ padding: 6 }}><FiEye size={14} /></Link>
                  {b.status === 'pending' && (
                    <button className="btn btn-icon" style={{ padding: 6, background: 'var(--rose-50)', color: 'var(--rose-600)', border: '1px solid var(--rose-200)', borderRadius: 6 }} onClick={() => cancel(b.id)}>
                      <FiXCircle size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}