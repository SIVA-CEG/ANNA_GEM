import { useState, useEffect } from 'react'
import { FiSave } from 'react-icons/fi'
import api from '../../utils/api'
import toast from 'react-hot-toast'

const FIELDS = [
  ['school_name', 'School Name'],
  ['school_address', 'School Address'],
  ['school_phone', 'School Phone'],
  ['school_email', 'School Email'],
  ['upi_id', 'UPI ID'],
  ['bank_name', 'Bank Name'],
  ['bank_account', 'Bank Account Number'],
  ['ifsc_code', 'IFSC Code'],
  ['account_holder', 'Account Holder Name'],
  ['booking_lead_days', 'Minimum Booking Lead Days'],
  ['max_advance_days', 'Maximum Advance Booking Days'],
]

export default function AdminSettings() {
  const [settings, setSettings] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/settings').then(({ data }) => setSettings(data.data || {})).finally(() => setLoading(false))
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      await api.put('/settings', { settings })
      toast.success('Settings saved!')
    } catch { toast.error('Failed to save settings') } finally { setSaving(false) }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} /></div>

  return (
    <div className="animate-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><div className="page-title">Settings</div><div className="page-subtitle">School info, payment details & booking rules</div></div>
        <button className="btn btn-primary btn-sm" onClick={save} disabled={saving}><FiSave size={14} /> {saving ? 'Saving…' : 'Save Changes'}</button>
      </div>

      <div className="card" style={{ padding: 24, maxWidth: 620 }}>
        {FIELDS.map(([key, label]) => (
          <div className="form-group" key={key}>
            <label className="form-label">{label}</label>
            <input
              className="form-input"
              value={settings[key] || ''}
              onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
            />
          </div>
        ))}
      </div>
    </div>
  )
}