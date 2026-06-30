import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { FiArrowLeft, FiCheckCircle, FiXCircle, FiDownload, FiPhone, FiMail, FiCalendar, FiClock } from 'react-icons/fi'
import api from '../../utils/api'
import { formatDate, formatTime, formatCurrency, formatDateTime, statusColor, paymentMethodLabel } from '../../utils/helpers'
import { generateReceiptPDF } from '../../utils/receiptPDF'
import toast from 'react-hot-toast'

export default function AdminBookingDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)

  const fetch = async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`)
      setBooking(data.data)
    } catch { toast.error('Booking not found') } finally { setLoading(false) }
  }

  useEffect(() => { fetch() }, [id])

  const approve = async () => {
    setActing(true)
    try {
      await api.put(`/bookings/${id}/approve`)
      toast.success('Booking approved! School will be notified.')
      fetch()
    } catch { toast.error('Failed to approve') } finally { setActing(false) }
  }

  const reject = async () => {
    if (!rejectReason.trim()) { toast.error('Provide a reason'); return }
    setActing(true)
    try {
      await api.put(`/bookings/${id}/reject`, { reason: rejectReason })
      toast.success('Booking rejected')
      setShowReject(false)
      fetch()
    } catch { toast.error('Failed') } finally { setActing(false) }
  }

  const verifyPayment = async () => {
    if (!booking?.payment_id) return
    setActing(true)
    try {
      await api.put(`/payments/${booking.payment_id}/verify`)
      toast.success('Payment verified! Receipt generated.')
      fetch()
    } catch { toast.error('Failed to verify') } finally { setActing(false) }
  }

  const complete = async () => {
    setActing(true)
    try {
      await api.put(`/bookings/${id}/complete`)
      toast.success('Booking marked complete')
      fetch()
    } catch { toast.error('Failed') } finally { setActing(false) }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} /></div>
  if (!booking) return <div className="card"><div className="empty-state"><p>Booking not found</p></div></div>

  const InfoRow = ({ label, value, icon: Icon }) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
      {Icon && <Icon size={15} color="var(--text-tertiary)" style={{ marginTop: 2 }} />}
      <div>
        <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginTop: 1 }}>{value || '—'}</div>
      </div>
    </div>
  )

  return (
    <div className="animate-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
        <button className="btn btn-ghost btn-icon" onClick={() => navigate(-1)}><FiArrowLeft size={18} /></button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 18, color: 'var(--emerald-700)' }}>{booking.booking_number}</span>
            <span className={`badge ${statusColor(booking.status)}`}>{booking.status}</span>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            Submitted {formatDateTime(booking.created_at)}
          </div>
        </div>
        {/* Actions */}
        <div style={{ display: 'flex', gap: 10 }}>
          {booking.status === 'pending' && (
            <>
              <button className="btn btn-primary" onClick={approve} disabled={acting}>
                <FiCheckCircle size={15} /> Approve
              </button>
              <button className="btn btn-danger" onClick={() => setShowReject(true)} disabled={acting}>
                <FiXCircle size={15} /> Reject
              </button>
            </>
          )}
          {booking.status === 'approved' && booking.payment_status === 'pending' && booking.payment_id && (
            <button className="btn btn-primary" onClick={verifyPayment} disabled={acting}>
              Verify Payment
            </button>
          )}
          {booking.status === 'approved' && booking.payment_status === 'verified' && (
            <button className="btn btn-secondary" onClick={complete} disabled={acting}>
              Mark Complete
            </button>
          )}
          {booking.receipt_id && (
            <button className="btn btn-secondary" onClick={() => generateReceiptPDF(booking)}>
              <FiDownload size={15} /> Receipt
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Booking details */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 20, color: 'var(--emerald-700)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Booking Details</h3>
          <InfoRow label="Date" value={formatDate(booking.date)} icon={FiCalendar} />
          <InfoRow label="Time Slot" value={`${formatTime(booking.start_time)} – ${formatTime(booking.end_time)}`} icon={FiClock} />
          <InfoRow label="Amount" value={formatCurrency(booking.amount)} />
          <InfoRow label="Purpose" value={booking.purpose} />
          <InfoRow label="Expected Students" value={booking.expected_students} />
          {booking.special_requirements && <InfoRow label="Special Requirements" value={booking.special_requirements} />}
          {booking.rejection_reason && (
            <div className="alert alert-danger" style={{ marginTop: 12 }}>
              <div>
                <strong>Rejection Reason:</strong>
                <div>{booking.rejection_reason}</div>
              </div>
            </div>
          )}
          {booking.approved_by_name && (
            <InfoRow label={booking.status === 'approved' ? 'Approved By' : 'Reviewed By'} value={`${booking.approved_by_name} · ${formatDateTime(booking.approved_at)}`} />
          )}
        </div>

        {/* School info */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 20, color: 'var(--emerald-700)', textTransform: 'uppercase', letterSpacing: 0.5 }}>School Information</h3>
          <InfoRow label="School Name" value={booking.school_name} />
          <InfoRow label="School Code" value={booking.school_code} />
          <InfoRow label="Principal" value={booking.principal_name} />
          <InfoRow label="Address" value={booking.school_address} />
          <InfoRow label="Contact Email" value={booking.booked_by_email} icon={FiMail} />
          <InfoRow label="Contact Phone" value={booking.contact_phone || booking.booked_by_phone} icon={FiPhone} />
          <InfoRow label="Booked By" value={booking.booked_by_name} />
        </div>

        {/* Payment info */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 20, color: 'var(--emerald-700)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Payment Information</h3>
          {!booking.payment_id ? (
            <div className="alert alert-warning">
              {booking.status === 'approved' ? 'Awaiting payment submission from school.' : 'No payment information available yet.'}
            </div>
          ) : (
            <>
              <InfoRow label="Payment Number" value={booking.payment_number} />
              <InfoRow label="Method" value={paymentMethodLabel(booking.payment_method)} />
              <InfoRow label="Transaction Ref" value={booking.transaction_ref} />
              <InfoRow label="Payment Date" value={formatDate(booking.payment_date)} />
              <InfoRow label="Amount Paid" value={formatCurrency(booking.paid_amount)} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4 }}>Status</span>
                <span className={`badge ${statusColor(booking.payment_status)}`}>{booking.payment_status}</span>
              </div>
            </>
          )}
        </div>

        {/* Receipt */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 20, color: 'var(--emerald-700)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Receipt</h3>
          {!booking.receipt_id ? (
            <div className="alert alert-info">Receipt will be generated after payment is verified.</div>
          ) : (
            <>
              <InfoRow label="Receipt Number" value={booking.receipt_number} />
              <InfoRow label="Issued At" value={formatDateTime(booking.issued_at)} />
              <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={() => generateReceiptPDF(booking)}>
                <FiDownload size={15} /> Download PDF Receipt
              </button>
            </>
          )}
        </div>
      </div>

      {/* Reject modal */}
      {showReject && (
        <div className="modal-backdrop" onClick={() => setShowReject(false)}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight: 800 }}>Reject Booking</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowReject(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Reason for rejection *</label>
                <textarea className="form-input" rows={3} value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="e.g. Conflict with another booking…" autoFocus />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReject(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={reject} disabled={acting}>{acting ? 'Rejecting…' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}