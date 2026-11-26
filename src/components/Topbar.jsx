import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, Moon, Sun, ChevronDown, UserRound, Settings, LogOut } from 'lucide-react'
import GlobalSearch from './GlobalSearch'
import NotificationPanel from './NotificationPanel'
import { Avatar } from './ui'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useClickOutside } from '../hooks/useClickOutside'

export default function Topbar({ onMenu, onLogout }) {
  const { theme, toggleTheme } = useTheme()
  const { profile } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setMenuOpen(false), [])
  useClickOutside(ref, close, menuOpen)

  return (
    <header className="topbar">
      <button className="icon-btn topbar-btn menu-btn" onClick={onMenu} aria-label="Open menu">
        <Menu size={20} />
      </button>

      <GlobalSearch />

      <div className="topbar-actions">
        <button className="icon-btn topbar-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title="Toggle theme">
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <NotificationPanel />

        <div className="dropdown-wrap" ref={ref}>
          <button className="profile-btn" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label="Account menu">
            <Avatar name={profile.name} src={profile.avatar} size={36} />
            <span className="profile-meta">
              <strong>{profile.name}</strong>
              <small>{profile.role}</small>
            </span>
            <ChevronDown size={16} className="profile-chevron" />
          </button>
          {menuOpen && (
            <div className="dropdown profile-menu" role="menu">
              <div className="profile-menu-head">
                <Avatar name={profile.name} src={profile.avatar} size={40} />
                <div>
                  <strong>{profile.name}</strong>
                  <small>{profile.email}</small>
                </div>
              </div>
              <Link to="/profile" className="menu-item" role="menuitem" onClick={close}>
                <UserRound size={16} /> My profile
              </Link>
              <Link to="/settings" className="menu-item" role="menuitem" onClick={close}>
                <Settings size={16} /> Settings
              </Link>
              <button
                className="menu-item text-danger"
                role="menuitem"
                onClick={() => {
                  close()
                  onLogout()
                }}
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
