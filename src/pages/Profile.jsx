import { useRef, useState } from 'react'
import { Camera, Mail, MapPin, Phone, Briefcase, CalendarDays, Pencil, Save, X, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { Avatar, Card, Field, PageHeader } from '../components/ui'
import { formatDate, formatNumber, isValidEmail } from '../utils/format'

const MAX_AVATAR = 300 * 1024

export default function Profile() {
  const { profile, updateProfile } = useAuth()
  const { customers, orders, products } = useData()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(profile)
  const [errors, setErrors] = useState({})
  const fileRef = useRef(null)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const onAvatar = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Unsupported file', 'Please choose an image.')
    if (file.size > MAX_AVATAR) return toast.error('Image too large', 'Choose an image under 300 KB.')
    const reader = new FileReader()
    reader.onload = () => {
      updateProfile({ avatar: reader.result })
      setForm((f) => ({ ...f, avatar: reader.result }))
      toast.success('Profile photo updated')
    }
    reader.readAsDataURL(file)
  }

  const save = (e) => {
    e.preventDefault()
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters.'
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.'
    if (form.phone && !/^[+\d\s()-]{7,20}$/.test(form.phone)) next.phone = 'Use digits, spaces, +, ( ) or - only.'
    if (form.bio.length > 240) next.bio = 'Keep your bio under 240 characters.'
    setErrors(next)
    if (Object.keys(next).length) return
    updateProfile({ ...form, name: form.name.trim(), email: form.email.trim() })
    setEditing(false)
    toast.success('Profile saved', 'Your changes have been stored in this browser.')
  }

  const cancel = () => {
    setForm(profile)
    setErrors({})
    setEditing(false)
  }

  return (
    <div className="page">
      <PageHeader
        title="Profile"
        subtitle="Your personal information"
        actions={
          !editing && (
            <button className="btn btn-primary" onClick={() => { setForm(profile); setEditing(true) }}>
              <Pencil size={16} /> Edit profile
            </button>
          )
        }
      />

      <div className="profile-layout">
        <section className="card profile-card">
          <div className="profile-cover" />
          <div className="profile-identity">
            <div className="profile-avatar">
              <Avatar name={profile.name} src={profile.avatar} size={96} />
              <button className="avatar-edit" onClick={() => fileRef.current?.click()} aria-label="Change profile photo" title="Change photo">
                <Camera size={16} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onAvatar} />
            </div>
            <h2>{profile.name}</h2>
            <p className="muted">{profile.role} · {profile.company}</p>
            {profile.avatar && (
              <button className="btn btn-ghost btn-sm" onClick={() => { updateProfile({ avatar: '' }); setForm((f) => ({ ...f, avatar: '' })); toast.info('Profile photo removed') }}>
                <Trash2 size={14} /> Remove photo
              </button>
            )}
          </div>
          <ul className="profile-facts">
            <li><Mail size={16} /> {profile.email}</li>
            <li><Phone size={16} /> {profile.phone || '—'}</li>
            <li><MapPin size={16} /> {profile.location || '—'}</li>
            <li><Briefcase size={16} /> {profile.role}</li>
            <li><CalendarDays size={16} /> Member since {formatDate(profile.memberSince, { month: 'long', year: 'numeric' })}</li>
          </ul>
          <div className="profile-stats">
            <div><strong>{formatNumber(customers.length)}</strong><small>Customers</small></div>
            <div><strong>{formatNumber(orders.length, { compact: true })}</strong><small>Orders</small></div>
            <div><strong>{formatNumber(products.length)}</strong><small>Products</small></div>
          </div>
        </section>

        <Card title={editing ? 'Edit details' : 'About'} subtitle={editing ? 'Update your personal information' : 'Profile details'}>
          {editing ? (
            <form className="form-grid" onSubmit={save} noValidate>
              <Field label="Full name *" error={errors.name} htmlFor="pr-name">
                <input id="pr-name" className="input" value={form.name} onChange={set('name')} />
              </Field>
              <Field label="Email *" error={errors.email} htmlFor="pr-email">
                <input id="pr-email" className="input" type="email" value={form.email} onChange={set('email')} />
              </Field>
              <Field label="Role" htmlFor="pr-role">
                <input id="pr-role" className="input" value={form.role} onChange={set('role')} />
              </Field>
              <Field label="Phone" error={errors.phone} htmlFor="pr-phone">
                <input id="pr-phone" className="input" value={form.phone} onChange={set('phone')} />
              </Field>
              <Field label="Location" htmlFor="pr-location">
                <input id="pr-location" className="input" value={form.location} onChange={set('location')} />
              </Field>
              <Field label="Company" htmlFor="pr-company">
                <input id="pr-company" className="input" value={form.company} onChange={set('company')} />
              </Field>
              <div className="span-full">
                <Field label="Bio" error={errors.bio} hint={`${form.bio.length}/240 characters`} htmlFor="pr-bio">
                  <textarea id="pr-bio" className="input textarea" rows={4} value={form.bio} onChange={set('bio')} />
                </Field>
              </div>
              <div className="form-actions span-full">
                <button type="button" className="btn btn-ghost" onClick={cancel}><X size={16} /> Cancel</button>
                <button type="submit" className="btn btn-primary"><Save size={16} /> Save changes</button>
              </div>
            </form>
          ) : (
            <div className="about">
              <p className="about-bio">{profile.bio || 'No bio yet.'}</p>
              <dl className="about-grid">
                <div><dt>Full name</dt><dd>{profile.name}</dd></div>
                <div><dt>Email</dt><dd>{profile.email}</dd></div>
                <div><dt>Role</dt><dd>{profile.role}</dd></div>
                <div><dt>Phone</dt><dd>{profile.phone || '—'}</dd></div>
                <div><dt>Location</dt><dd>{profile.location || '—'}</dd></div>
                <div><dt>Company</dt><dd>{profile.company}</dd></div>
              </dl>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
