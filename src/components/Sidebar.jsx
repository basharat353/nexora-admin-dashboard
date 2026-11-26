import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, ChartLine, Users, Package, ShoppingCart, CreditCard, FileText,
  MessageSquare, Settings, UserRound, LogOut, ChevronsLeft, X, Sparkles,
} from 'lucide-react'
import Logo from './Logo'
import { useData } from '../context/DataContext'

const NAV = [
  {
    section: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/analytics', label: 'Analytics', icon: ChartLine },
    ],
  },
  {
    section: 'Management',
    items: [
      { to: '/customers', label: 'Customers', icon: Users },
      { to: '/products', label: 'Products', icon: Package },
      { to: '/orders', label: 'Orders', icon: ShoppingCart, badge: 'orders' },
      { to: '/transactions', label: 'Transactions', icon: CreditCard },
      { to: '/reports', label: 'Reports', icon: FileText },
      { to: '/messages', label: 'Messages', icon: MessageSquare, badge: 'messages' },
    ],
  },
  {
    section: 'Account',
    items: [
      { to: '/settings', label: 'Settings', icon: Settings },
      { to: '/profile', label: 'Profile', icon: UserRound },
    ],
  },
]

export default function Sidebar({ open, collapsed, onClose, onToggleCollapse, onLogout }) {
  const { orders, conversations } = useData()
  const badges = {
    orders: orders.filter((o) => o.status === 'Pending').length,
    messages: conversations.reduce((s, c) => s + c.unread, 0),
  }

  return (
    <>
      <div className={`sidebar-overlay${open ? ' is-visible' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar${open ? ' is-open' : ''}${collapsed ? ' is-collapsed' : ''}`} aria-label="Main navigation">
        <div className="sidebar-head">
          <Logo compact={collapsed} />
          <button className="icon-btn sidebar-close" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV.map((group) => (
            <div key={group.section} className="nav-group">
              <span className="nav-section">{group.section}</span>
              {group.items.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink key={to} to={to} end={end} className="nav-link" title={collapsed ? label : undefined} onClick={onClose}>
                  <Icon size={19} />
                  <span className="nav-label">{label}</span>
                  {badge && badges[badge] > 0 && <span className="nav-badge">{badges[badge]}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="upgrade-card">
            <Sparkles size={18} />
            <strong>Nexora Pro</strong>
            <p>Unlock forecasting and team workspaces.</p>
            <span className="upgrade-note">Demo feature</span>
          </div>
          <button className="nav-link nav-logout" onClick={onLogout} title={collapsed ? 'Logout' : undefined}>
            <LogOut size={19} />
            <span className="nav-label">Logout</span>
          </button>
          <button className="collapse-btn" onClick={onToggleCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <ChevronsLeft size={18} />
          </button>
        </div>
      </aside>
    </>
  )
}
