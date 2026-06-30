import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import {
  FiHome,
  FiCalendar,
  FiBookOpen,
  FiDollarSign,
  FiUsers,
  FiSettings,
  FiBarChart2,
  FiLogOut,
  FiBell,
  FiMenu,
  FiX,
  FiMapPin
} from 'react-icons/fi'

import { FaSchool } from 'react-icons/fa'
import { useAuth } from '../../context/AuthContext'
import { useNotif } from '../../context/NotifContext'
import { getInitials, fromNow } from '../../utils/helpers'
import toast from 'react-hot-toast'

const NAV = [
  { to: '/admin', icon: FiHome, label: 'Dashboard', end: true },
  { to: '/admin/slots', icon: FiCalendar, label: 'Slots' },
  { to: '/admin/bookings', icon: FiBookOpen, label: 'Bookings' },
  { to: '/admin/payments', icon: FiDollarSign, label: 'Payments' },
  { to: '/admin/schools', icon: FaSchool, label: 'Schools' },
  { to: '/admin/users', icon: FiUsers, label: 'Users' },
  { to: '/admin/reports', icon: FiBarChart2, label: 'Reports' },
  { to: '/admin/settings', icon: FiSettings, label: 'Settings' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { notifications, unread, fetchNotifications, markRead, markAllRead } = useNotif()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [notifOpen, setNotifOpen] = useState(false)

  useEffect(() => { fetchNotifications() }, [])

  const handleLogout = () => {
    logout()
    toast.success('Signed out')
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-base)' }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 'var(--sidebar-width)' : 64,
        background: 'white',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.25s cubic-bezier(0.4,0,0.2,1)',
        overflow: 'hidden',
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        height: '100vh',
        zIndex: 50,
      }}>
        {/* Sidebar Header */}
        <div style={{ padding: sidebarOpen ? '20px 20px 16px' : '20px 14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--emerald-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FiMapPin size={16} color="white" />
          </div>
          {sidebarOpen && (
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>Anna Gem School</div>
              <div style={{ fontSize: 10, color: 'var(--text-tertiary)', fontWeight: 500, whiteSpace: 'nowrap' }}>Admin Portal</div>
            </div>
          )}
          <button className="btn btn-ghost btn-icon" style={{ marginLeft: 'auto', flexShrink: 0 }} onClick={() => setSidebarOpen(s => !s)}>
            {sidebarOpen ? <FiX size={16} /> : <FiMenu size={16} />}
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 0', overflowY: 'auto', overflowX: 'hidden' }}>
          {NAV.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to} to={to} end={end}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: sidebarOpen ? '9px 20px' : '9px 18px',
                margin: '1px 8px',
                borderRadius: 'var(--radius)',
                textDecoration: 'none',
                fontSize: 13.5, fontWeight: isActive ? 700 : 500,
                color: isActive ? 'var(--emerald-700)' : 'var(--text-secondary)',
                background: isActive ? 'var(--emerald-50)' : 'transparent',
                transition: 'all 0.15s',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              })}
            >
              <Icon size={17} style={{ flexShrink: 0 }} />
              {sidebarOpen && label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: '14px 12px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px', borderRadius: 'var(--radius)', background: 'var(--slate-50)' }}>
            <div className="avatar avatar-sm avatar-green" style={{ flexShrink: 0 }}>{getInitials(user?.name)}</div>
            {sidebarOpen && (
              <>
                <div style={{ overflow: 'hidden', flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-tertiary)', fontWeight: 500, textTransform: 'capitalize' }}>{user?.role?.replace('_', ' ')}</div>
                </div>
                <button className="btn btn-ghost btn-icon" onClick={handleLogout} title="Sign out" style={{ padding: 6 }}>
                  <FiLogOut size={15} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top bar */}
        <header style={{
          height: 'var(--header-height)', display: 'flex', alignItems: 'center',
          padding: '0 28px', background: 'white',
          borderBottom: '1px solid var(--border)',
          gap: 12, position: 'sticky', top: 0, zIndex: 40,
        }}>
          <div style={{ flex: 1 }} />

          {/* Notifications */}
          <div style={{ position: 'relative' }}>
            <button className="btn btn-ghost btn-icon" onClick={() => { setNotifOpen(s => !s); fetchNotifications() }} style={{ position: 'relative' }}>
              <FiBell size={18} />
              {unread > 0 && (
                <span style={{ position: 'absolute', top: 4, right: 4, width: 17, height: 17, borderRadius: '50%', background: 'var(--rose-500)', color: 'white', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid white' }}>
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div style={{ position: 'absolute', right: 0, top: '110%', width: 340, background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', zIndex: 100, overflow: 'hidden' }}>
                <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
                  {unread > 0 && <button className="btn btn-ghost btn-sm" onClick={markAllRead} style={{ fontSize: 12, padding: '4px 8px' }}>Mark all read</button>}
                </div>
                <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>No notifications</div>
                  ) : notifications.map(n => (
                    <div key={n.id} onClick={() => markRead(n.id)} style={{ padding: '12px 16px', cursor: 'pointer', background: n.is_read ? 'transparent' : 'var(--emerald-50)', borderBottom: '1px solid var(--slate-100)', transition: 'background 0.15s' }}>
                      <div style={{ fontSize: 13, fontWeight: n.is_read ? 500 : 700, color: 'var(--text-primary)', marginBottom: 2 }}>{n.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{n.message}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>{fromNow(n.created_at)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, padding: '28px', overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}