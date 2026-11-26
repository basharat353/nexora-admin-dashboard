import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, ShieldAlert, ChartLine, Users, Zap } from 'lucide-react'
import Logo from '../components/Logo'
import { Field } from '../components/ui'
import { DEMO_CREDENTIALS, useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { isValidEmail } from '../utils/format'

export default function Login() {
  const { isAuthenticated, login, profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: DEMO_CREDENTIALS.email, password: DEMO_CREDENTIALS.password })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) return <Navigate to="/" replace />

  const onSubmit = (e) => {
    e.preventDefault()
    const next = {}
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.'
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters.'
    setErrors(next)
    if (Object.keys(next).length) return
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      if (login(form.email, form.password)) {
        toast.success('Welcome back!', `Signed in as ${profile.name}`)
        navigate(location.state?.from || '/', { replace: true })
      } else {
        setErrors({ password: 'Incorrect demo credentials. Use the details shown below.' })
      }
    }, 450)
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <Logo />
        <div className="login-hero-copy">
          <h1>Revenue intelligence for modern teams.</h1>
          <p>Track sales, customers and growth in one beautifully simple workspace.</p>
          <ul>
            <li><ChartLine size={18} /> Real-time style revenue analytics</li>
            <li><Users size={18} /> Customer and order management</li>
            <li><Zap size={18} /> One-click CSV reporting</li>
          </ul>
        </div>
        <small>© {new Date().getFullYear()} Nexora Analytics · Portfolio demo</small>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={onSubmit} noValidate>
          <div className="login-mobile-logo"><Logo /></div>
          <h2>Sign in</h2>
          <p className="muted">Welcome back. Enter your details to continue.</p>

          <Field label="Email address" error={errors.email} htmlFor="login-email">
            <div className="input-icon">
              <Mail size={16} />
              <input id="login-email" className="input" type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </Field>
          <Field label="Password" error={errors.password} htmlFor="login-password">
            <div className="input-icon">
              <Lock size={16} />
              <input id="login-password" className="input" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" className="input-action" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>

          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>
            {loading ? <span className="spinner spinner-sm" /> : 'Sign in to dashboard'}
          </button>

          <div className="demo-note">
            <ShieldAlert size={18} />
            <div>
              <strong>Demo sign-in only</strong>
              <span>
                Email <code>{DEMO_CREDENTIALS.email}</code> · Password <code>{DEMO_CREDENTIALS.password}</code>. This is
                not real, secure authentication — it only stores a flag in your browser.
              </span>
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}
