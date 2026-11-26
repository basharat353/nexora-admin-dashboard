import { useCallback, useRef, useState } from 'react'
import { Bell, CheckCheck, ShoppingBag, UserPlus, Server, Trash2, X } from 'lucide-react'
import { useNotifications } from '../context/NotificationContext'
import { useClickOutside } from '../hooks/useClickOutside'
import { timeAgo } from '../utils/format'
import { EmptyState } from './ui'

const TYPE_META = {
  order: { icon: ShoppingBag, tone: 'blue', label: 'Orders' },
  customer: { icon: UserPlus, tone: 'violet', label: 'Customers' },
  system: { icon: Server, tone: 'amber', label: 'System' },
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'order', label: 'Orders' },
  { key: 'customer', label: 'Customers' },
  { key: 'system', label: 'System' },
]

export default function NotificationPanel() {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('all')
  const ref = useRef(null)
  const { notifications, unreadCount, markRead, markAllRead, remove, clearAll } = useNotifications()
  const close = useCallback(() => setOpen(false), [])
  useClickOutside(ref, close, open)

  const visible = notifications.filter((n) =>
    filter === 'all' ? true : filter === 'unread' ? !n.read : n.type === filter,
  )

  return (
    <div className="dropdown-wrap" ref={ref}>
      <button className="icon-btn topbar-btn" onClick={() => setOpen((o) => !o)} aria-label={`Notifications (${unreadCount} unread)`} aria-expanded={open}>
        <Bell size={19} />
        {unreadCount > 0 && <span className="dot-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="dropdown notif-panel" role="dialog" aria-label="Notifications">
          <div className="notif-head">
            <div>
              <h3>Notifications</h3>
              <p>{unreadCount ? `${unreadCount} unread` : 'You are all caught up'}</p>
            </div>
            <button className="icon-btn icon-btn-sm" onClick={close} aria-label="Close notifications">
              <X size={16} />
            </button>
          </div>
          <div className="notif-filters">
            {FILTERS.map((f) => (
              <button key={f.key} className={`chip${filter === f.key ? ' is-active' : ''}`} onClick={() => setFilter(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
          <div className="notif-list">
            {visible.length === 0 ? (
              <EmptyState icon={Bell} title="No notifications" message="New activity will show up here." />
            ) : (
              visible.map((n) => {
                const meta = TYPE_META[n.type] || TYPE_META.system
                const Icon = meta.icon
                return (
                  <div key={n.id} className={`notif-item${n.read ? '' : ' is-unread'}`}>
                    <span className={`notif-icon tone-${meta.tone}`}>
                      <Icon size={16} />
                    </span>
                    <button className="notif-content" onClick={() => markRead(n.id)} title={n.read ? undefined : 'Mark as read'}>
                      <strong>{n.title}</strong>
                      <span>{n.message}</span>
                      <small>{timeAgo(n.time)} · {meta.label}</small>
                    </button>
                    <div className="notif-actions">
                      {!n.read && (
                        <button className="icon-btn icon-btn-sm" onClick={() => markRead(n.id)} aria-label="Mark as read" title="Mark as read">
                          <CheckCheck size={14} />
                        </button>
                      )}
                      <button className="icon-btn icon-btn-sm" onClick={() => remove(n.id)} aria-label="Delete notification" title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
          <div className="notif-foot">
            <button className="btn btn-ghost btn-sm" onClick={markAllRead} disabled={!unreadCount}>
              <CheckCheck size={15} /> Mark all as read
            </button>
            <button className="btn btn-ghost btn-sm text-danger" onClick={clearAll} disabled={!notifications.length}>
              <Trash2 size={15} /> Clear all
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
