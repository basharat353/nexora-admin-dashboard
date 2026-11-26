import { createContext, useContext, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'

export const LANGUAGES = [
  { code: 'en', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
]

const DEFAULT_SETTINGS = {
  language: 'en',
  timezone: 'UTC',
  currency: 'USD',
  notifications: {
    orders: true,
    customers: true,
    system: true,
    emailDigest: false,
    weeklyReport: true,
    sounds: false,
  },
  account: {
    companyName: 'Nexora Analytics',
    website: 'https://nexora.io',
    billingEmail: 'billing@nexora.io',
  },
}

const SettingsContext = createContext(null)

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useLocalStorage('settings', DEFAULT_SETTINGS)

  const value = useMemo(
    () => ({
      settings,
      updateSettings: (patch) => setSettings((s) => ({ ...s, ...patch })),
      setNotificationPref: (key, enabled) =>
        setSettings((s) => ({ ...s, notifications: { ...s.notifications, [key]: enabled } })),
      resetSettings: () => setSettings(DEFAULT_SETTINGS),
    }),
    [settings, setSettings],
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export const useSettings = () => useContext(SettingsContext)
