import { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FiSearch, FiFilter, FiEye, FiCheckCircle, FiXCircle } from 'react-icons/fi'
import api from '../../utils/api'
import { formatDate, formatTime, formatCurrency, statusColor } from '../../utils/helpers'
import toast from 'react-hot-toast'

const STATUSES = ['', 'pending', 'approved', 'rejected', 'cancelled', 'completed']

export default function AdminBookings() {
  const [params] = useSearchParams()
  const [bookings, setBookings] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState(params.get('status') || '')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [acting, setActing] = useState(false)

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    try {
      const q = new URLSearchParams({ page, limit: 15 })
      if (status) q.set('status', status)
      const { data } = await api.get(`/bookings?${q}`)
      const filtered = search
        ? (data.data || []).filter(b => b.school_name?.toLowerCase().includes(search.toLowerCase()) || b.booking_number?.includes(search))
        : (data.data || [])
      setBookings(filtered)
      setPagination(data.pagination || {})
    } finally { setLoading(false) }
  }, [status, page, search])

  useEffect(() => { fetchBookings() }, [fetchBookings])

  const approve = async (id) => {
    setActing(true)
    try {
      await api.put(`/bookings/${id}/approve`)
      toast.success('Booking approved!')
      fetchBookings()
    } catch { toast.error('Failed to approve') } finally { setActing(false) }
  }

  const reject = async () => {
    if (!rejectReason.trim()) { toast.error('Please provide a reason'); return }
    setActing(true)
    try {
      await api.put(`/bookings/${rejectModal}/reject`, { reason: rejectReason })
      toast.success('Booking rejected')
      setRejectModal(null)
      setRejectReason('')
      fetchBookings()
    } catch { toast.error('Failed to reject') } finally { setActing(false) }
  }

  const totalPages = Math.ceil((pagination.total || 0) / 15)

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-title">Bookings</div>
        <div className="page-subtitle">Manage all playground booking requests</div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '14px 16px', marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <FiSearch size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input className="form-input" style={{ paddingLeft: 32, paddingTop: 8, paddingBottom: 8 }} placeholder="Search school or booking #…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-input" style={{ width: 160 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All Statuses</option>
          {STATUSES.filter(Boolean).map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{pagination.total || 0} results</span>
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Booking #</th>
              <th>School</th>
              <th>Date & Time</th>
              <th>Purpose</th>
              <th>Amount</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: 'auto', width: 24, height: 24, borderWidth: 2 }} /></td></tr>
            ) : bookings.length === 0 ? (
              <tr><td colSpan={8}><div className="empty-state" style={{ padding: '40px 0' }}>No bookings found</div></td></tr>
            ) : bookings.map(b => (
              <tr key={b.id}>
                <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: 'var(--emerald-700)' }}>{b.booking_number}</span></td>
                <td>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{b.school_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{b.school_code}</div>
                </td>
                <td>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{formatDate(b.date)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{formatTime(b.start_time)} – {formatTime(b.end_time)}</div>
                </td>
                <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, color: 'var(--text-secondary)' }}>{b.purpose || '—'}</td>
                <td style={{ fontWeight: 700 }}>{formatCurrency(b.amount)}</td>
                <td><span className={`badge ${statusColor(b.payment_status || 'pending')}`}>{b.payment_status || 'unpaid'}</span></td>
                <td><span className={`badge ${statusColor(b.status)}`}>{b.status}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Link to={`/admin/bookings/${b.id}`} className="btn btn-ghost btn-icon" title="View details" style={{ padding: 6 }}>
                      <FiEye size={14} />
                    </Link>
                    {b.status === 'pending' && (
                      <>
                        <button className="btn btn-icon" style={{ padding: 6, background: 'var(--emerald-50)', color: 'var(--emerald-700)', border: '1px solid var(--emerald-200)', borderRadius: 6 }} onClick={() => approve(b.id)} disabled={acting} title="Approve">
                          <FiCheckCircle size={14} />
                        </button>
                        <button className="btn btn-icon" style={{ padding: 6, background: 'var(--rose-50)', color: 'var(--rose-600)', border: '1px solid var(--rose-200)', borderRadius: 6 }} onClick={() => setRejectModal(b.id)} title="Reject">
                          <FiXCircle size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</button>
          <span style={{ display: 'flex', alignItems: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="modal-backdrop" onClick={() => setRejectModal(null)}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight: 800 }}>Reject Booking</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setRejectModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>Please provide a reason for rejecting this booking. The school will be notified.</p>
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <textarea className="form-input" rows={3} placeholder="e.g. Slot already reserved, maintenance scheduled…" value={rejectReason} onChange={e => setRejectReason(e.target.value)} autoFocus />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRejectModal(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={reject} disabled={acting}>
                {acting ? 'Rejecting…' : 'Reject Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}