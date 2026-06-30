import { useState, useEffect, useCallback } from 'react'
import { FiSearch, FiCheckCircle, FiSlash } from 'react-icons/fi'
import api from '../../utils/api'
import { formatCurrency, formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function AdminSchools() {
  const [schools, setSchools] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchSchools = useCallback(async () => {
    setLoading(true)
    try {
      const q = search ? `?search=${encodeURIComponent(search)}` : ''
      const { data } = await api.get(`/schools${q}`)
      setSchools(data.data || [])
    } finally { setLoading(false) }
  }, [search])

  useEffect(() => { const t = setTimeout(fetchSchools, 300); return () => clearTimeout(t) }, [fetchSchools])

  const toggleVerify = async (s) => {
    try {
      await api.put(`/schools/${s.id}`, { is_verified: !s.is_verified })
      toast.success(s.is_verified ? 'Verification removed' : 'School verified!')
      fetchSchools()
    } catch { toast.error('Failed to update') }
  }

  const toggleActive = async (s) => {
    try {
      await api.put(`/schools/${s.id}`, { is_active: !s.is_active })
      toast.success(s.is_active ? 'School deactivated' : 'School activated')
      fetchSchools()
    } catch { toast.error('Failed to update') }
  }

  return (
    <div className="animate-in">
      <div className="page-header"><div className="page-title">Schools</div><div className="page-subtitle">Manage registered schools and their verification status</div></div>

      <div style={{ position: 'relative', maxWidth: 360, marginBottom: 16 }}>
        <FiSearch size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
        <input className="form-input" style={{ paddingLeft: 32 }} placeholder="Search by name or code…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead><tr><th>School</th><th>Code</th><th>Principal</th><th>Bookings</th><th>Total Paid</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: 'auto', width: 24, height: 24, borderWidth: 2 }} /></td></tr>
            ) : schools.length === 0 ? (
              <tr><td colSpan={8}><div className="empty-state" style={{ padding: '40px 0' }}>No schools found</div></td></tr>
            ) : schools.map(s => (
              <tr key={s.id}>
                <td><div style={{ fontWeight: 700, fontSize: 13 }}>{s.name}</div><div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{s.city}</div></td>
                <td><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{s.school_code}</span></td>
                <td style={{ fontSize: 12 }}>{s.principal_name || '—'}</td>
                <td style={{ fontWeight: 700 }}>{s.total_bookings}</td>
                <td style={{ fontWeight: 700 }}>{formatCurrency(s.total_paid)}</td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span className={`badge ${s.is_verified ? 'badge-verified' : 'badge-pending'}`}>{s.is_verified ? 'Verified' : 'Unverified'}</span>
                    <span className={`badge ${s.is_active ? 'badge-approved' : 'badge-cancelled'}`}>{s.is_active ? 'Active' : 'Inactive'}</span>
                  </div>
                </td>
                <td style={{ fontSize: 12 }}>{formatDate(s.created_at)}</td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-icon" style={{ padding: 6 }} title={s.is_verified ? 'Unverify' : 'Verify'} onClick={() => toggleVerify(s)}>
                      <FiCheckCircle size={14} color={s.is_verified ? 'var(--emerald-600)' : 'var(--text-tertiary)'} />
                    </button>
                    <button className="btn btn-ghost btn-icon" style={{ padding: 6 }} title={s.is_active ? 'Deactivate' : 'Activate'} onClick={() => toggleActive(s)}>
                      <FiSlash size={14} color={s.is_active ? 'var(--rose-500)' : 'var(--text-tertiary)'} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}