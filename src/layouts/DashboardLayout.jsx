import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useLocalStorage } from '../hooks/useLocalStorage'

export function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-label="Loading page">
      <span className="spinner" />
    </div>
  )
}

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useLocalStorage('sidebarCollapsed', false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const { logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  // Lock page scroll while the mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const doLogout = () => {
    setConfirmLogout(false)
    logout()
    toast.info('Signed out', 'You have been logged out of the demo.')
    navigate('/login', { replace: true })
  }

  return (
    <div className={`app-shell${collapsed ? ' sidebar-collapsed' : ''}`}>
      <Sidebar
        open={mobileOpen}
        collapsed={collapsed}
        onClose={() => setMobileOpen(false)}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onLogout={() => {
          setMobileOpen(false)
          setConfirmLogout(true)
        }}
      />
      <div className="app-main">
        <Topbar onMenu={() => setMobileOpen(true)} onLogout={() => setConfirmLogout(true)} />
        <main className="app-content">
          <Suspense fallback={<PageLoader />}>
            <div className="page-enter" key={location.pathname + location.search}>
              <Outlet />
            </div>
          </Suspense>
        </main>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        message="You will return to the demo sign-in screen. Your sample data stays saved in this browser."
        confirmLabel="Log out"
        tone="primary"
        onConfirm={doLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  )
}
