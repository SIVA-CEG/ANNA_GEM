import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { FiHome, FiCalendar, FiBookOpen, FiUser, FiLogOut, FiBell, FiMenu, FiX, FiMapPin } from 'react-icons/fi'
import { useAuth } from '../../context/AuthContext'
import { useNotif } from '../../context/NotifContext'
import { getInitials, fromNow } from '../../utils/helpers'
import toast from 'react-hot-toast'

const NAV = [
  { to: '/school', icon: FiHome, label: 'Dashboard', end: true },
  { to: '/school/slots', icon: FiCalendar, label: 'Browse Slots' },
  { to: '/school/bookings', icon: FiBookOpen, label: 'My Bookings' },
  { to: '/school/profile', icon: FiUser, label: 'Profile' },
]

export default function SchoolLayout() {
  const { user, logout } = useAuth()
  const { notifications, unread, fetchNotifications, markRead, markAllRead } = useNotif()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [notifOpen, setNotifOpen] = useState(false)

  useEffect(() => { fetchNotifications() }, [])

  const handleLogout = () => { logout(); toast.success('Signed out'); navigate('/login') }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-base)' }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 240 : 60,
        background: 'white', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        transition: 'width 0.25s cubic-bezier(0.4,0,0.2,1)',
        overflow: 'hidden', flexShrink: 0,
        position: 'sticky', top: 0, height: '100vh', zIndex: 50,
      }}>
        <div style={{ padding: sidebarOpen ? '20px 18px 16px' : '20px 12px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--emerald-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FiMapPin size={16} color="white" />
          </div>
          {sidebarOpen && (
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap' }}>Playground Booking</div>
              <div style={{ fontSize: 10, color: 'var(--emerald-600)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>{user?.school_name || 'School Portal'}</div>
            </div>
          )}
          <button className="btn btn-ghost btn-icon" style={{ marginLeft: 'auto', flexShrink: 0 }} onClick={() => setSidebarOpen(s => !s)}>
            {sidebarOpen ? <FiX size={16} /> : <FiMenu size={16} />}
          </button>
        </div>

        {/* School info banner */}
        {sidebarOpen && user?.school_code && (
          <div style={{ margin: '10px 10px 0', padding: '10px 12px', background: 'var(--emerald-50)', borderRadius: 'var(--radius)', border: '1px solid var(--emerald-100)' }}>
            <div style={{ fontSize: 10, color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>School Code</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--emerald-700)', fontFamily: 'monospace' }}>{user.school_code}</div>
          </div>
        )}

        <nav style={{ flex: 1, padding: '12px 0', overflowY: 'auto', overflowX: 'hidden' }}>
          {NAV.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: sidebarOpen ? '9px 18px' : '9px 18px',
                margin: '1px 8px', borderRadius: 'var(--radius)',
                textDecoration: 'none', fontSize: 13.5, fontWeight: isActive ? 700 : 500,
                color: isActive ? 'var(--emerald-700)' : 'var(--text-secondary)',
                background: isActive ? 'var(--emerald-50)' : 'transparent',
                transition: 'all 0.15s', whiteSpace: 'nowrap', overflow: 'hidden',
              })}>
              <Icon size={17} style={{ flexShrink: 0 }} />
              {sidebarOpen && label}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: '14px 12px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 'var(--radius)', background: 'var(--slate-50)' }}>
            <div className="avatar avatar-sm avatar-amber" style={{ flexShrink: 0 }}>{getInitials(user?.name)}</div>
            {sidebarOpen && (
              <>
                <div style={{ overflow: 'hidden', flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-tertiary)' }}>Coordinator</div>
                </div>
                <button className="btn btn-ghost btn-icon" onClick={handleLogout} style={{ padding: 6 }}>
                  <FiLogOut size={15} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ height: 'var(--header-height)', display: 'flex', alignItems: 'center', padding: '0 28px', background: 'white', borderBottom: '1px solid var(--border)', gap: 12, position: 'sticky', top: 0, zIndex: 40 }}>
          <div style={{ flex: 1 }} />
          <div style={{ position: 'relative' }}>
            <button className="btn btn-ghost btn-icon" onClick={() => { setNotifOpen(s => !s); fetchNotifications() }} style={{ position: 'relative' }}>
              <FiBell size={18} />
              {unread > 0 && <span style={{ position: 'absolute', top: 4, right: 4, width: 17, height: 17, borderRadius: '50%', background: 'var(--rose-500)', color: 'white', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid white' }}>{unread > 9 ? '9+' : unread}</span>}
            </button>
            {notifOpen && (
              <div style={{ position: 'absolute', right: 0, top: '110%', width: 320, background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', zIndex: 100, overflow: 'hidden' }}>
                <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
                  {unread > 0 && <button className="btn btn-ghost btn-sm" onClick={markAllRead} style={{ fontSize: 12, padding: '4px 8px' }}>Mark all read</button>}
                </div>
                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {notifications.length === 0
                    ? <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>No notifications</div>
                    : notifications.map(n => (
                      <div key={n.id} onClick={() => markRead(n.id)} style={{ padding: '12px 16px', cursor: 'pointer', background: n.is_read ? 'transparent' : 'var(--emerald-50)', borderBottom: '1px solid var(--slate-100)' }}>
                        <div style={{ fontSize: 13, fontWeight: n.is_read ? 500 : 700 }}>{n.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4, marginTop: 2 }}>{n.message}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>{fromNow(n.created_at)}</div>
                      </div>
                    ))
                  }
                </div>
              </div>
            )}
          </div>
        </header>
        <main style={{ flex: 1, padding: '28px', overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}