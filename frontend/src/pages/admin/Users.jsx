import { useState, useEffect } from 'react'
import { FiPlus, FiTrash2, FiToggleLeft, FiToggleRight } from 'react-icons/fi'
import api from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { formatDate, getInitials } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function AdminUsers() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'admin' })
  const [saving, setSaving] = useState(false)

  const fetchUsers = async () => {
    setLoading(true)
    try { const { data } = await api.get('/users'); setUsers(data.data || []) } finally { setLoading(false) }
  }
  useEffect(() => { fetchUsers() }, [])

  const create = async () => {
    if (!form.name || !form.email || !form.password) return toast.error('Fill all required fields')
    setSaving(true)
    try {
      await api.post('/users', form)
      toast.success('Staff account created')
      setShowCreate(false)
      setForm({ name: '', email: '', password: '', phone: '', role: 'admin' })
      fetchUsers()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') } finally { setSaving(false) }
  }

  const toggleActive = async (id) => {
    try { await api.put(`/users/${id}/toggle-active`); fetchUsers() } catch { toast.error('Failed') }
  }

  const remove = async (id) => {
    if (!confirm('Remove this staff account?')) return
    try { await api.delete(`/users/${id}`); toast.success('Removed'); fetchUsers() } catch { toast.error('Failed') }
  }

  return (
    <div className="animate-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><div className="page-title">Office Staff</div><div className="page-subtitle">Manage admin and super admin accounts</div></div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}><FiPlus size={14} /> Add Staff</button>
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: 'auto', width: 24, height: 24, borderWidth: 2 }} /></td></tr>
            ) : users.map(u => (
              <tr key={u.id}>
                <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="avatar avatar-sm avatar-green">{getInitials(u.name)}</div><span style={{ fontWeight: 600 }}>{u.name}</span></div></td>
                <td style={{ fontSize: 12 }}>{u.email}</td>
                <td style={{ fontSize: 12 }}>{u.phone || '—'}</td>
                <td><span className="badge badge-approved" style={{ textTransform: 'capitalize' }}>{u.role.replace('_', ' ')}</span></td>
                <td><span className={`badge ${u.is_active ? 'badge-approved' : 'badge-cancelled'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                <td style={{ fontSize: 12 }}>{formatDate(u.created_at)}</td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-icon" style={{ padding: 6 }} onClick={() => toggleActive(u.id)} disabled={u.id === me.id}>
                      {u.is_active ? <FiToggleRight size={16} color="var(--emerald-600)" /> : <FiToggleLeft size={16} color="var(--text-tertiary)" />}
                    </button>
                    <button className="btn btn-ghost btn-icon" style={{ padding: 6 }} onClick={() => remove(u.id)} disabled={u.id === me.id}>
                      <FiTrash2 size={14} color="var(--rose-500)" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 style={{ fontWeight: 800 }}>Add Staff Account</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Full Name *</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email *</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Password *</label><input type="password" className="form-input" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={create} disabled={saving}>{saving ? 'Creating…' : 'Create Account'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}