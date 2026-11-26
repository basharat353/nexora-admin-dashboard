import { createContext, useCallback, useContext, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { getSeed } from '../data/seed'
import { useSettings } from './SettingsContext'

const NotificationContext = createContext(null)

const PREF_KEY = { order: 'orders', customer: 'customers', system: 'system' }

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useLocalStorage('notifications', () => getSeed().notifications)
  const { settings } = useSettings()
  const prefs = settings.notifications

  const notify = useCallback(
    (type, title, message) => {
      if (prefs[PREF_KEY[type]] === false) return
      setNotifications((list) => [
        { id: `N-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type, title, message, time: new Date().toISOString(), read: false },
        ...list,
      ].slice(0, 50))
    },
    [prefs, setNotifications],
  )

  const value = useMemo(
    () => ({
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      notify,
      markRead: (id) => setNotifications((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n))),
      markAllRead: () => setNotifications((list) => list.map((n) => ({ ...n, read: true }))),
      remove: (id) => setNotifications((list) => list.filter((n) => n.id !== id)),
      clearAll: () => setNotifications([]),
      resetNotifications: (list) => setNotifications(list),
    }),
    [notifications, notify, setNotifications],
  )

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export const useNotifications = () => useContext(NotificationContext)
