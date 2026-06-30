import { useState, useEffect, useCallback } from 'react'
import { FiCalendar, FiCheckCircle, FiUsers } from 'react-icons/fi'
import api from '../../utils/api'
import { formatTime, formatCurrency, formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function SchoolSlots() {
  const today = new Date().toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState(today)
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [bookModal, setBookModal] = useState(null)
  const [form, setForm] = useState({ purpose: '', expected_students: '', special_requirements: '' })
  const [submitting, setSubmitting] = useState(false)

  const fetchSlots = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/slots?date=${selectedDate}`)
      setSlots((data.data || []).filter(s => s.actually_available))
    } finally { setLoading(false) }
  }, [selectedDate])

  useEffect(() => { fetchSlots() }, [fetchSlots])

  const submitBooking = async () => {
    if (!form.purpose.trim()) { toast.error('Please describe the purpose'); return }
    setSubmitting(true)
    try {
      await api.post('/bookings', { slot_id: bookModal.id, ...form })
      toast.success('Booking request submitted! Awaiting office approval.')
      setBookModal(null)
      setForm({ purpose: '', expected_students: '', special_requirements: '' })
      fetchSlots()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit booking')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-title">Browse Available Slots</div>
        <div className="page-subtitle">Choose a date and time to book the playground</div>
      </div>

      <div className="card" style={{ padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
        <FiCalendar size={16} color="var(--emerald-600)" />
        <span style={{ fontWeight: 600, fontSize: 14 }}>Select Date:</span>
        <input type="date" className="form-input" style={{ width: 180 }} value={selectedDate} min={today} onChange={e => setSelectedDate(e.target.value)} />
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{formatDate(selectedDate, 'EEEE, dd MMMM yyyy')}</span>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" style={{ width: 28, height: 28, borderWidth: 2.5 }} /></div>
      ) : slots.length === 0 ? (
        <div className="card"><div className="empty-state"><FiCalendar size={40} /><h3>No slots available</h3><p>Try selecting a different date</p></div></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {slots.map(slot => (
            <div key={slot.id} className="card" style={{ padding: 20 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{formatTime(slot.start_time)} – {formatTime(slot.end_time)}</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 14 }}>{slot.duration_minutes} minutes</div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <div style={{ flex: 1, padding: '8px 12px', background: 'var(--slate-50)', borderRadius: 8, textAlign: 'center' }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--emerald-600)' }}>{formatCurrency(slot.base_price)}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>Price</div>
                </div>
                <div style={{ flex: 1, padding: '8px 12px', background: 'var(--slate-50)', borderRadius: 8, textAlign: 'center' }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--sky-600)' }}>{slot.max_capacity - slot.booked_count}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>Spots Left</div>
                </div>
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => setBookModal(slot)}>
                <FiCheckCircle size={14} /> Book This Slot
              </button>
            </div>
          ))}
        </div>
      )}

      {bookModal && (
        <div className="modal-backdrop" onClick={() => setBookModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight: 800 }}>Confirm Booking Request</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setBookModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="alert alert-info" style={{ marginBottom: 18 }}>
                {formatDate(selectedDate, 'EEEE, dd MMM yyyy')} · {formatTime(bookModal.start_time)} – {formatTime(bookModal.end_time)} · {formatCurrency(bookModal.base_price)}
              </div>
              <div className="form-group">
                <label className="form-label">Purpose of Booking *</label>
                <textarea className="form-input" rows={2} placeholder="e.g. Annual sports day practice" value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))} autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Number of Students</label>
                <input type="number" className="form-input" value={form.expected_students} onChange={e => setForm(f => ({ ...f, expected_students: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Special Requirements (optional)</label>
                <textarea className="form-input" rows={2} value={form.special_requirements} onChange={e => setForm(f => ({ ...f, special_requirements: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBookModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={submitBooking} disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}