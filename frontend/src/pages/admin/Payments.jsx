import { useState, useEffect, useCallback } from 'react'
import { FiCheckCircle, FiXCircle, FiSearch, FiDownload } from 'react-icons/fi'
import api from '../../utils/api'
import { formatDate, formatTime, formatCurrency, formatDateTime, statusColor, paymentMethodLabel } from '../../utils/helpers'
import { generateReceiptPDF } from '../../utils/receiptPDF'
import toast from 'react-hot-toast'

export default function AdminPayments() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [acting, setActing] = useState(null)
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const q = status ? `?status=${status}` : ''
      const { data } = await api.get(`/payments${q}`)
      setPayments(data.data || [])
    } finally { setLoading(false) }
  }, [status])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const verify = async (id) => {
    setActing(id)
    try {
      await api.put(`/payments/${id}/verify`)
      toast.success('Payment verified! Receipt generated.')
      fetchPayments()
    } catch { toast.error('Failed to verify') } finally { setActing(null) }
  }

  const reject = async () => {
    if (!rejectReason.trim()) { toast.error('Provide a reason'); return }
    setActing(rejectModal)
    try {
      await api.put(`/payments/${rejectModal}/reject`, { reason: rejectReason })
      toast.success('Payment rejected')
      setRejectModal(null)
      setRejectReason('')
      fetchPayments()
    } catch { toast.error('Failed') } finally { setActing(null) }
  }

  const pending = payments.filter(p => p.status === 'pending')
  const verified = payments.filter(p => p.status === 'verified')
  const totalVerified = verified.reduce((s, p) => s + parseFloat(p.amount || 0), 0)

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-title">Payments</div>
        <div className="page-subtitle">Review and verify school payment submissions</div>
      </div>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Pending Verification', value: pending.length, color: 'var(--amber-600)', bg: 'var(--amber-50)' },
          { label: 'Verified Payments', value: verified.length, color: 'var(--emerald-700)', bg: 'var(--emerald-50)' },
          { label: 'Total Revenue', value: formatCurrency(totalVerified), color: 'var(--emerald-700)', bg: 'var(--emerald-50)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: '16px 20px' }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2, fontWeight: 600 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center' }}>
        <select className="form-input" style={{ width: 180 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Payments</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Payment #</th>
              <th>School</th>
              <th>Booking</th>
              <th>Date</th>
              <th>Method</th>
              <th>Ref #</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: 'auto', width: 24, height: 24, borderWidth: 2 }} /></td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={9}><div className="empty-state" style={{ padding: '40px 0' }}>No payments found</div></td></tr>
            ) : payments.map(p => (
              <tr key={p.id}>
                <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: 'var(--emerald-700)' }}>{p.payment_number}</span></td>
                <td style={{ fontWeight: 600, fontSize: 13 }}>{p.school_name}</td>
                <td><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.booking_number}</span></td>
                <td style={{ fontSize: 12 }}>{formatDate(p.slot_date)}<br /><span style={{ color: 'var(--text-tertiary)' }}>{formatTime(p.start_time)}</span></td>
                <td style={{ fontSize: 12 }}>{paymentMethodLabel(p.payment_method)}</td>
                <td><span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-secondary)' }}>{p.transaction_ref}</span></td>
                <td style={{ fontWeight: 700 }}>{formatCurrency(p.amount)}</td>
                <td><span className={`badge ${statusColor(p.status)}`}>{p.status}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {p.status === 'pending' && (
                      <>
                        <button className="btn btn-icon" style={{ padding: 6, background: 'var(--emerald-50)', color: 'var(--emerald-700)', border: '1px solid var(--emerald-200)', borderRadius: 6 }} onClick={() => verify(p.id)} disabled={acting === p.id} title="Verify">
                          {acting === p.id ? <div className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} /> : <FiCheckCircle size={14} />}
                        </button>
                        <button className="btn btn-icon" style={{ padding: 6, background: 'var(--rose-50)', color: 'var(--rose-600)', border: '1px solid var(--rose-200)', borderRadius: 6 }} onClick={() => setRejectModal(p.id)} title="Reject">
                          <FiXCircle size={14} />
                        </button>
                      </>
                    )}
                    {p.status === 'verified' && p.screenshot_url && (
                      <a href={p.screenshot_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-icon" style={{ padding: 6 }} title="View screenshot">
                        <FiDownload size={14} />
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Reject modal */}
      {rejectModal && (
        <div className="modal-backdrop" onClick={() => setRejectModal(null)}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight: 800 }}>Reject Payment</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setRejectModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Reason *</label>
                <textarea className="form-input" rows={3} value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="e.g. Invalid transaction reference…" autoFocus />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRejectModal(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={reject}>Reject Payment</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}