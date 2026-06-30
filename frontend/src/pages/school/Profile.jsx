import { useState, useEffect } from 'react'
import { FiSave, FiLock } from 'react-icons/fi'
import api from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function SchoolProfile() {
  const { user, fetchMe } = useAuth()
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [saving, setSaving] = useState(false)

  const changePassword = async () => {
    if (pwForm.newPassword !== pwForm.confirm) return toast.error('Passwords do not match')
    if (pwForm.newPassword.length < 8) return toast.error('Min 8 characters')
    setSaving(true)
    try {
      await api.put('/auth/change-password', pwForm)
      toast.success('Password changed successfully')
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' })
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') } finally { setSaving(false) }
  }

  return (
    <div className="animate-in">
      <div className="page-header"><div className="page-title">Profile</div><div className="page-subtitle">Manage your school and account details</div></div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 20, color: 'var(--emerald-700)', textTransform: 'uppercase' }}>School Information</h3>
          {[
            ['School Name', user?.school_name],
            ['School Code', user?.school_code],
            ['Verification Status', user?.is_verified ? 'Verified ✅' : 'Pending Verification'],
            ['Coordinator Name', user?.name],
            ['Email', user?.email],
            ['Phone', user?.phone],
          ].map(([label, val]) => (
            <div key={label} style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>{label}</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>{val || '—'}</div>
            </div>
          ))}
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 20, color: 'var(--emerald-700)', textTransform: 'uppercase' }}>Change Password</h3>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input type="password" className="form-input" value={pwForm.currentPassword} onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input type="password" className="form-input" value={pwForm.newPassword} onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input type="password" className="form-input" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={changePassword} disabled={saving}>
            <FiLock size={14} /> {saving ? 'Updating…' : 'Update Password'}
          </button>
        </div>
      </div>
    </div>
  )
}