// DEMO authentication only. It just remembers a flag in LocalStorage and is NOT secure.
import { createContext, useContext, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'

export const DEMO_CREDENTIALS = { email: 'admin@nexora.io', password: 'demo1234' }

const DEFAULT_PROFILE = {
  name: 'Alex Morgan',
  email: 'admin@nexora.io',
  role: 'Head of Growth',
  phone: '+1 (415) 555-0142',
  location: 'San Francisco, USA',
  company: 'Nexora Analytics',
  bio: 'Leads growth and revenue operations. Loves clean dashboards and well-labelled charts.',
  avatar: '',
  memberSince: '2024-03-12T09:00:00.000Z',
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useLocalStorage('session', null)
  const [profile, setProfile] = useLocalStorage('profile', DEFAULT_PROFILE)

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(session),
      profile,
      login: (email, password) => {
        const ok =
          email.trim().toLowerCase() === DEMO_CREDENTIALS.email && password === DEMO_CREDENTIALS.password
        if (ok) setSession({ email: DEMO_CREDENTIALS.email, at: new Date().toISOString() })
        return ok
      },
      logout: () => setSession(null),
      updateProfile: (patch) => setProfile((p) => ({ ...p, ...patch })),
    }),
    [session, profile, setSession, setProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
