import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { FiArrowLeft, FiDownload, FiCalendar, FiClock, FiCreditCard } from 'react-icons/fi'
import api from '../../utils/api'
import { formatDate, formatTime, formatCurrency, formatDateTime, statusColor, paymentMethodLabel } from '../../utils/helpers'
import { generateReceiptPDF } from '../../utils/receiptPDF'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function SchoolBookingDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)

  const fetch = async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`)
      setBooking(data.data)
    } catch { toast.error('Booking not found') } finally { setLoading(false) }
  }
  useEffect(() => { fetch() }, [id])

  const payNow = async () => {
    setPaying(true)
    try {
      const { data } = await api.post('/payments/razorpay/create-order', { booking_id: id })
      const { order_id, amount, currency, key_id, booking_number } = data.data

      const options = {
        key: key_id,
        amount,
        currency,
        name: 'Anna Gem School',
        description: `Playground Booking — ${booking_number}`,
        order_id,
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.phone,
        },
        theme: { color: '#059669' },
        handler: async (response) => {
          try {
            await api.post('/payments/razorpay/verify', {
              booking_id: id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            toast.success('Payment successful! Receipt generated.')
            fetch()
          } catch (err) {
            toast.error('Payment verification failed. Contact the office if money was deducted.')
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (resp) => {
        toast.error(resp.error.description || 'Payment failed')
        setPaying(false)
      })
      rzp.open()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start payment')
      setPaying(false)
    }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} /></div>
  if (!booking) return <div className="card"><div className="empty-state"><p>Booking not found</p></div></div>

  const InfoRow = ({ label, value, icon: Icon }) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
      {Icon && <Icon size={15} color="var(--text-tertiary)" style={{ marginTop: 2 }} />}
      <div>
        <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</div>
        <div style={{ fontSize: 14, fontWeight: 600, marginTop: 1 }}>{value || '—'}</div>
      </div>
    </div>
  )

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
        <button className="btn btn-ghost btn-icon" onClick={() => navigate(-1)}><FiArrowLeft size={18} /></button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 18, color: 'var(--emerald-700)' }}>{booking.booking_number}</span>
            <span className={`badge ${statusColor(booking.status)}`}>{booking.status}</span>
          </div>
        </div>
        {booking.status === 'approved' && !booking.payment_id && (
          <button className="btn btn-primary" onClick={payNow} disabled={paying}>
            <FiCreditCard size={15} /> {paying ? 'Opening…' : `Pay ${formatCurrency(booking.amount)}`}
          </button>
        )}
        {booking.receipt_id && (
          <button className="btn btn-secondary" onClick={() => generateReceiptPDF(booking)}><FiDownload size={15} /> Receipt</button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 20, color: 'var(--emerald-700)', textTransform: 'uppercase' }}>Booking Details</h3>
          <InfoRow label="Date" value={formatDate(booking.date)} icon={FiCalendar} />
          <InfoRow label="Time Slot" value={`${formatTime(booking.start_time)} – ${formatTime(booking.end_time)}`} icon={FiClock} />
          <InfoRow label="Amount" value={formatCurrency(booking.amount)} />
          <InfoRow label="Purpose" value={booking.purpose} />
          {booking.rejection_reason && <div className="alert alert-danger"><div><strong>Rejection Reason:</strong> {booking.rejection_reason}</div></div>}
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 20, color: 'var(--emerald-700)', textTransform: 'uppercase' }}>Payment Status</h3>
          {!booking.payment_id ? (
            <div className="alert alert-info">
              {booking.status === 'approved'
                ? 'Approved! Click "Pay Now" above to pay via UPI, card, or netbanking.'
                : 'Payment can be made once your booking is approved.'}
            </div>
          ) : (
            <>
              <InfoRow label="Payment Number" value={booking.payment_number} />
              <InfoRow label="Method" value={paymentMethodLabel(booking.payment_method)} />
              <InfoRow label="Transaction Ref" value={booking.transaction_ref} />
              <span className={`badge ${statusColor(booking.payment_status)}`}>{booking.payment_status}</span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}