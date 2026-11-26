import { useState } from 'react'
import { Sun, Moon, Monitor, Palette, Bell, Building2, Database, Check, Globe, RotateCcw, Trash2 } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useSettings, LANGUAGES } from '../context/SettingsContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'
import { Card, Field, PageHeader, Toggle } from '../components/ui'
import { clearAppStorage } from '../hooks/useLocalStorage'
import { isValidEmail } from '../utils/format'

const TABS = [
  { key: 'general', label: 'General', icon: Palette },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'account', label: 'Account', icon: Building2 },
  { key: 'data', label: 'Data & privacy', icon: Database },
]

const THEMES = [
  { key: 'light', label: 'Light', icon: Sun },
  { key: 'dark', label: 'Dark', icon: Moon },
  { key: 'system', label: 'System', icon: Monitor },
]

const TIMEZONES = ['UTC', 'America/New_York', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Karachi', 'Asia/Singapore', 'Australia/Sydney']

function GeneralTab() {
  const { mode, setMode } = useTheme()
  const { settings, updateSettings } = useSettings()
  const toast = useToast()
  return (
    <>
      <Card title="Appearance" subtitle="Choose how Nexora looks on this device">
        <div className="theme-options">
          {THEMES.map(({ key, label, icon: Icon }) => (
            <button key={key} className={`theme-option${mode === key ? ' is-active' : ''}`} onClick={() => { setMode(key); toast.success('Theme updated', `${label} theme applied.`) }} aria-pressed={mode === key}>
              <span className={`theme-preview theme-preview-${key}`}>
                <span /><span /><span />
              </span>
              <span className="theme-option-label">
                <Icon size={16} /> {label}
                {mode === key && <Check size={16} className="theme-check" />}
              </span>
            </button>
          ))}
        </div>
      </Card>
      <Card title="Language & region" subtitle="Interface language preference (UI demo — translations are not included)">
        <div className="form-grid">
          <Field label="Language" htmlFor="s-lang">
            <div className="input-icon">
              <Globe size={16} />
              <select id="s-lang" className="select" value={settings.language} onChange={(e) => { updateSettings({ language: e.target.value }); toast.success('Language preference saved', 'This demo keeps the interface in English.') }}>
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
          </Field>
          <Field label="Time zone" htmlFor="s-tz">
            <select id="s-tz" className="select" value={settings.timezone} onChange={(e) => { updateSettings({ timezone: e.target.value }); toast.success('Time zone saved') }}>
              {TIMEZONES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Currency" htmlFor="s-cur" hint="Sample data is shown in USD">
            <select id="s-cur" className="select" value={settings.currency} onChange={(e) => { updateSettings({ currency: e.target.value }); toast.success('Currency preference saved') }}>
              {['USD', 'EUR', 'GBP', 'PKR', 'AED'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
        </div>
      </Card>
    </>
  )
}

function NotificationsTab() {
  const { settings, setNotificationPref } = useSettings()
  const toast = useToast()
  const prefs = settings.notifications
  const set = (key, label) => (value) => {
    setNotificationPref(key, value)
    toast.success(`${label} ${value ? 'enabled' : 'disabled'}`)
  }
  return (
    <>
      <Card title="In-app notifications" subtitle="Choose which events appear in the notification panel">
        <div className="toggle-list">
          <Toggle id="n-orders" label="New orders" description="When an order is placed or its status changes" checked={prefs.orders} onChange={set('orders', 'Order notifications')} />
          <Toggle id="n-customers" label="New customers" description="When a customer signs up or is added" checked={prefs.customers} onChange={set('customers', 'Customer notifications')} />
          <Toggle id="n-system" label="System updates" description="Stock alerts, maintenance and product changes" checked={prefs.system} onChange={set('system', 'System notifications')} />
        </div>
      </Card>
      <Card title="Email & sounds" subtitle="Preferences are saved, but this demo does not send real emails">
        <div className="toggle-list">
          <Toggle id="n-digest" label="Daily email digest" description="A summary of yesterday's activity" checked={prefs.emailDigest} onChange={set('emailDigest', 'Daily digest')} />
          <Toggle id="n-weekly" label="Weekly performance report" description="Revenue and growth highlights every Monday" checked={prefs.weeklyReport} onChange={set('weeklyReport', 'Weekly report')} />
          <Toggle id="n-sounds" label="Notification sounds" description="Play a sound for new notifications" checked={prefs.sounds} onChange={set('sounds', 'Sounds')} />
        </div>
      </Card>
    </>
  )
}

function AccountTab() {
  const { settings, updateSettings } = useSettings()
  const toast = useToast()
  const [form, setForm] = useState(settings.account)
  const [errors, setErrors] = useState({})
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwErrors, setPwErrors] = useState({})

  const saveAccount = (e) => {
    e.preventDefault()
    const next = {}
    if (form.companyName.trim().length < 2) next.companyName = 'Company name is required.'
    if (form.website && !/^https?:\/\/\S+\.\S+/.test(form.website)) next.website = 'Use a full URL starting with http:// or https://'
    if (!isValidEmail(form.billingEmail)) next.billingEmail = 'Enter a valid email address.'
    setErrors(next)
    if (Object.keys(next).length) return
    updateSettings({ account: { ...form, companyName: form.companyName.trim() } })
    toast.success('Account settings saved')
  }

  const changePassword = (e) => {
    e.preventDefault()
    const next = {}
    if (!pw.current) next.current = 'Enter your current password.'
    if (pw.next.length < 8) next.next = 'Use at least 8 characters.'
    else if (!/[A-Z]/.test(pw.next) || !/\d/.test(pw.next)) next.next = 'Include at least one capital letter and one number.'
    if (pw.confirm !== pw.next) next.confirm = 'Passwords do not match.'
    setPwErrors(next)
    if (Object.keys(next).length) return
    setPw({ current: '', next: '', confirm: '' })
    toast.info('Password form validated', 'Demo only — no password is changed or stored.')
  }

  return (
    <>
      <Card title="Workspace" subtitle="Company details shown on reports">
        <form className="form-grid" onSubmit={saveAccount} noValidate>
          <Field label="Company name" error={errors.companyName} htmlFor="a-company">
            <input id="a-company" className="input" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </Field>
          <Field label="Website" error={errors.website} htmlFor="a-web">
            <input id="a-web" className="input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </Field>
          <Field label="Billing email" error={errors.billingEmail} htmlFor="a-billing">
            <input id="a-billing" className="input" type="email" value={form.billingEmail} onChange={(e) => setForm({ ...form, billingEmail: e.target.value })} />
          </Field>
          <div className="form-actions span-full">
            <button className="btn btn-primary" type="submit">Save changes</button>
          </div>
        </form>
      </Card>
      <Card title="Change password" subtitle="Demo form with validation — passwords are never saved">
        <form className="form-grid" onSubmit={changePassword} noValidate>
          <Field label="Current password" error={pwErrors.current} htmlFor="pw-cur">
            <input id="pw-cur" className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          </Field>
          <Field label="New password" error={pwErrors.next} hint="8+ characters, a capital letter and a number" htmlFor="pw-new">
            <input id="pw-new" className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </Field>
          <Field label="Confirm new password" error={pwErrors.confirm} htmlFor="pw-confirm">
            <input id="pw-confirm" className="input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </Field>
          <div className="form-actions span-full">
            <button className="btn btn-secondary" type="submit">Update password</button>
          </div>
        </form>
      </Card>
    </>
  )
}

function DataTab() {
  const { resetDemoData } = useData()
  const { resetSettings } = useSettings()
  const { logout } = useAuth()
  const toast = useToast()
  const [confirm, setConfirm] = useState(null)

  const run = () => {
    if (confirm === 'reset') {
      resetDemoData()
      toast.success('Demo data reset', 'Fresh sample data has been generated for today.')
    } else if (confirm === 'clear') {
      clearAppStorage()
      resetSettings()
      logout()
      window.location.assign('/login')
    }
    setConfirm(null)
  }

  return (
    <Card title="Data & privacy" subtitle="All data lives only in this browser's LocalStorage">
      <div className="danger-list">
        <div className="danger-row">
          <div>
            <strong>Reset demo data</strong>
            <p>Replace customers, products, orders, messages and notifications with freshly generated sample data.</p>
          </div>
          <button className="btn btn-secondary" onClick={() => setConfirm('reset')}><RotateCcw size={16} /> Reset data</button>
        </div>
        <div className="danger-row">
          <div>
            <strong>Clear all local data</strong>
            <p>Remove everything Nexora saved in this browser, including your profile and settings, then sign out.</p>
          </div>
          <button className="btn btn-danger" onClick={() => setConfirm('clear')}><Trash2 size={16} /> Clear storage</button>
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm === 'clear' ? 'Clear all local data?' : 'Reset demo data?'}
        message={confirm === 'clear' ? 'This removes all saved data and signs you out. This cannot be undone.' : 'Your changes to customers, products and orders will be replaced with new sample data.'}
        confirmLabel={confirm === 'clear' ? 'Clear everything' : 'Reset data'}
        onConfirm={run}
        onCancel={() => setConfirm(null)}
      />
    </Card>
  )
}

export default function Settings() {
  const [tab, setTab] = useState('general')
  return (
    <div className="page">
      <PageHeader title="Settings" subtitle="Manage preferences for your workspace" />
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} className={`settings-tab${tab === key ? ' is-active' : ''}`} onClick={() => setTab(key)} aria-current={tab === key ? 'page' : undefined}>
              <Icon size={17} /> {label}
            </button>
          ))}
        </nav>
        <div className="settings-content">
          {tab === 'general' && <GeneralTab />}
          {tab === 'notifications' && <NotificationsTab />}
          {tab === 'account' && <AccountTab />}
          {tab === 'data' && <DataTab />}
        </div>
      </div>
    </div>
  )
}
