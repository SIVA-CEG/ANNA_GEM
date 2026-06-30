import { useState, useEffect, useCallback } from 'react'
import { FiPlus, FiTrash2, FiEdit2, FiCalendar, FiCopy, FiCheck } from 'react-icons/fi'
import api from '../../utils/api'
import { formatDate, formatTime, formatCurrency } from '../../utils/helpers'
import toast from 'react-hot-toast'

const DEFAULT_TIMES = [
  { start: '06:00', end: '08:00' },
  { start: '08:00', end: '10:00' },
  { start: '10:00', end: '12:00' },
  { start: '14:00', end: '16:00' },
  { start: '16:00', end: '18:00' },
  { start: '18:00', end: '20:00' },
]

export default function AdminSlots() {
  const today = new Date().toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState(today)
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [form, setForm] = useState({ date: today, start_time: '06:00', end_time: '08:00', base_price: 500, max_capacity: 1, notes: '' })
  const [editSlot, setEditSlot] = useState(null)
  const [saving, setSaving] = useState(false)

  // Bulk create state
  const [bulk, setBulk] = useState({ from: today, to: today, times: [...DEFAULT_TIMES], price: 500 })

  const fetchSlots = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/slots?date=${selectedDate}`)
      setSlots(data.data || [])
    } finally { setLoading(false) }
  }, [selectedDate])

  useEffect(() => { fetchSlots() }, [fetchSlots])

  const handleCreate = async () => {
    setSaving(true)
    try {
      await api.post('/slots', form)
      toast.success('Slot created!')
      setShowCreate(false)
      fetchSlots()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create slot')
    } finally { setSaving(false) }
  }

  const handleUpdate = async () => {
    setSaving(true)
    try {
      await api.put(`/slots/${editSlot.id}`, editSlot)
      toast.success('Slot updated!')
      setEditSlot(null)
      fetchSlots()
    } catch { toast.error('Failed to update slot') } finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this slot? Any active bookings will prevent deletion.')) return
    try {
      await api.delete(`/slots/${id}`)
      toast.success('Slot deleted')
      fetchSlots()
    } catch (err) { toast.error(err.response?.data?.message || 'Cannot delete slot') }
  }

  const handleToggleAvail = async (slot) => {
    try {
      await api.put(`/slots/${slot.id}`, { ...slot, is_available: !slot.is_available })
      fetchSlots()
      toast.success(slot.is_available ? 'Slot marked unavailable' : 'Slot marked available')
    } catch { toast.error('Failed to update') }
  }

  const handleBulkCreate = async () => {
    setSaving(true)
    const slots = []
    const cur = new Date(bulk.from)
    const end = new Date(bulk.to)
    while (cur <= end) {
      const date = cur.toISOString().split('T')[0]
      bulk.times.forEach(t => slots.push({ date, start_time: t.start, end_time: t.end, base_price: parseFloat(bulk.price), max_capacity: 1 }))
      cur.setDate(cur.getDate() + 1)
    }
    try {
      const { data } = await api.post('/slots/bulk', { slots })
      toast.success(`${data.created} slots created!`)
      setShowBulk(false)
      fetchSlots()
    } catch { toast.error('Bulk create failed') } finally { setSaving(false) }
  }

  const F = ({ label, children }) => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {children}
    </div>
  )

  return (
    <div className="animate-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="page-title">Slot Management</div>
          <div className="page-subtitle">Create and manage playground booking slots</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowBulk(true)}>
            <FiCopy size={14} /> Bulk Create
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => { setForm(f => ({ ...f, date: selectedDate })); setShowCreate(true) }}>
            <FiPlus size={14} /> New Slot
          </button>
        </div>
      </div>

      {/* Date picker */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
        <FiCalendar size={16} color="var(--emerald-600)" />
        <span style={{ fontWeight: 600, fontSize: 14 }}>Select Date:</span>
        <input type="date" className="form-input" style={{ width: 180 }} value={selectedDate} min={today} onChange={e => setSelectedDate(e.target.value)} />
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{formatDate(selectedDate, 'EEEE, dd MMMM yyyy')}</span>
        <span style={{ marginLeft: 'auto', background: 'var(--emerald-50)', color: 'var(--emerald-700)', padding: '4px 12px', borderRadius: 'var(--radius-full)', fontSize: 12, fontWeight: 700 }}>
          {slots.length} slot{slots.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Slots Grid */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" style={{ width: 28, height: 28, borderWidth: 2.5 }} /></div>
      ) : slots.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <FiCalendar size={40} />
            <h3>No slots for this date</h3>
            <p>Create individual slots or use bulk create to add multiple at once</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: 14 }} onClick={() => setShowCreate(true)}>
              <FiPlus size={14} /> Create Slot
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {slots.map(slot => (
            <div key={slot.id} className="card" style={{ padding: 20, opacity: slot.is_available ? 1 : 0.65, transition: 'all 0.2s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
                    {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>
                    {slot.duration_minutes} minutes
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-ghost btn-icon" style={{ padding: 6 }} onClick={() => setEditSlot({ ...slot })}>
                    <FiEdit2 size={14} />
                  </button>
                  <button className="btn btn-ghost btn-icon" style={{ padding: 6, color: 'var(--rose-500)' }} onClick={() => handleDelete(slot.id)}>
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <div style={{ flex: 1, padding: '8px 12px', background: 'var(--slate-50)', borderRadius: 8, textAlign: 'center' }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--emerald-600)' }}>{formatCurrency(slot.base_price)}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 1 }}>Price</div>
                </div>
                <div style={{ flex: 1, padding: '8px 12px', background: 'var(--slate-50)', borderRadius: 8, textAlign: 'center' }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--sky-600)' }}>{slot.booked_count || 0}/{slot.max_capacity}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 1 }}>Booked</div>
                </div>
              </div>

              {slot.notes && <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12, padding: '6px 10px', background: 'var(--slate-50)', borderRadius: 6 }}>{slot.notes}</div>}

              <button
                onClick={() => handleToggleAvail(slot)}
                className={`btn btn-sm`}
                style={{
                  width: '100%',
                  background: slot.is_available ? 'var(--emerald-50)' : 'var(--slate-100)',
                  color: slot.is_available ? 'var(--emerald-700)' : 'var(--text-secondary)',
                  border: `1px solid ${slot.is_available ? 'var(--emerald-200)' : 'var(--border)'}`,
                }}>
                {slot.is_available ? <><FiCheck size={13} /> Available</> : 'Mark Available'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight: 800 }}>Create New Slot</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="modal-body">
              <F label="Date"><input type="date" className="form-input" value={form.date} min={today} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></F>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <F label="Start Time"><input type="time" className="form-input" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} /></F>
                <F label="End Time"><input type="time" className="form-input" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} /></F>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <F label="Base Price (₹)"><input type="number" className="form-input" value={form.base_price} onChange={e => setForm(f => ({ ...f, base_price: e.target.value }))} /></F>
                <F label="Max Capacity"><input type="number" className="form-input" min={1} value={form.max_capacity} onChange={e => setForm(f => ({ ...f, max_capacity: parseInt(e.target.value) }))} /></F>
              </div>
              <F label="Notes (optional)"><textarea className="form-input" rows={2} placeholder="Any special notes…" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></F>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? <><div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Saving…</> : 'Create Slot'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editSlot && (
        <div className="modal-backdrop" onClick={() => setEditSlot(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight: 800 }}>Edit Slot</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditSlot(null)}>✕</button>
            </div>
            <div className="modal-body">
              <F label="Base Price (₹)"><input type="number" className="form-input" value={editSlot.base_price} onChange={e => setEditSlot(s => ({ ...s, base_price: e.target.value }))} /></F>
              <F label="Max Capacity"><input type="number" className="form-input" min={1} value={editSlot.max_capacity} onChange={e => setEditSlot(s => ({ ...s, max_capacity: parseInt(e.target.value) }))} /></F>
              <F label="Notes"><textarea className="form-input" rows={2} value={editSlot.notes || ''} onChange={e => setEditSlot(s => ({ ...s, notes: e.target.value }))} /></F>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditSlot(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Create Modal */}
      {showBulk && (
        <div className="modal-backdrop" onClick={() => setShowBulk(false)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight: 800 }}>Bulk Create Slots</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowBulk(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <F label="From Date"><input type="date" className="form-input" value={bulk.from} min={today} onChange={e => setBulk(b => ({ ...b, from: e.target.value }))} /></F>
                <F label="To Date"><input type="date" className="form-input" value={bulk.to} min={bulk.from} onChange={e => setBulk(b => ({ ...b, to: e.target.value }))} /></F>
              </div>
              <F label="Default Price (₹) per slot"><input type="number" className="form-input" value={bulk.price} onChange={e => setBulk(b => ({ ...b, price: e.target.value }))} /></F>
              <div className="form-group">
                <label className="form-label">Time Slots to Create</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {bulk.times.map((t, i) => (
                    <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--slate-50)', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>
                      <input type="checkbox" defaultChecked style={{ accentColor: 'var(--emerald-600)' }} />
                      {formatTime(t.start)} – {formatTime(t.end)}
                    </label>
                  ))}
                </div>
              </div>
              <div className="alert alert-info" style={{ fontSize: 12 }}>
                This will create slots for every day in the selected range. Already-existing slots are skipped automatically.
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulk(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkCreate} disabled={saving}>
                {saving ? 'Creating…' : 'Create All Slots'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}