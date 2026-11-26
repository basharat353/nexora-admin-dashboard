// Small presentational building blocks shared across pages.
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, X, FlaskConical } from 'lucide-react'
import { gradientFor, initials } from '../utils/format'
import { DATE_RANGES } from '../utils/dates'

const TONES = {
  Active: 'success', Paid: 'success', Delivered: 'success', Completed: 'success', 'In Stock': 'success',
  Pending: 'warning', Processing: 'info', Shipped: 'violet', Draft: 'neutral', 'Low Stock': 'warning',
  Inactive: 'neutral', Archived: 'neutral', Cancelled: 'danger', Failed: 'danger', Refunded: 'neutral', 'Out of Stock': 'danger',
}

export function Badge({ children, tone }) {
  return (
    <span className={`badge badge-${tone || TONES[children] || 'neutral'}`}>
      <span className="badge-dot" />
      {children}
    </span>
  )
}

export function Avatar({ name, src, size = 36 }) {
  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.38) }
  if (src) return <img className="avatar" src={src} alt={name} style={style} />
  return (
    <span className="avatar" style={{ ...style, background: gradientFor(name) }} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  )
}

export function SampleTag() {
  return (
    <span className="sample-tag" title="All figures are generated demo data">
      <FlaskConical size={13} /> Sample data
    </span>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', label = 'Search' }) {
  return (
    <label className="search-input">
      <Search size={16} />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} />
      {value && (
        <button type="button" className="search-clear" onClick={() => onChange('')} aria-label="Clear search">
          <X size={14} />
        </button>
      )}
    </label>
  )
}

export function SelectFilter({ value, onChange, options, label }) {
  return (
    <select className="select" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o
        return (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        )
      })}
    </select>
  )
}

export function DateRangeTabs({ value, onChange, ranges = DATE_RANGES }) {
  return (
    <div className="segmented" role="tablist" aria-label="Date range">
      {ranges.map((r) => (
        <button
          key={r.key}
          role="tab"
          aria-selected={value === r.key}
          className={value === r.key ? 'is-active' : ''}
          onClick={() => onChange(r.key)}
          title={r.label}
        >
          {r.short}
        </button>
      ))}
    </div>
  )
}

export function SortHeader({ label, sortKey, current, dir, onSort, align }) {
  const active = current === sortKey
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <th className={align === 'right' ? 'text-right' : undefined} aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button className={`th-sort${active ? ' is-active' : ''}`} onClick={() => onSort(sortKey)}>
        {label}
        <Icon size={13} />
      </button>
    </th>
  )
}

export function Pagination({ page, totalPages, onChange, total, pageSize }) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  const pages = []
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }
  return (
    <div className="pagination">
      <span className="pagination-info">
        Showing <strong>{from}–{to}</strong> of <strong>{total}</strong>
      </span>
      <div className="pagination-controls">
        <button className="page-btn" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Previous page">
          <ChevronLeft size={16} />
        </button>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="page-gap">…</span>
          ) : (
            <button key={p} className={`page-btn${p === page ? ' is-active' : ''}`} onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}>
              {p}
            </button>
          ),
        )}
        <button className="page-btn" onClick={() => onChange(page + 1)} disabled={page === totalPages} aria-label="Next page">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon = Search, title, message, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={22} />
      </span>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  )
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  )
}

export function Toggle({ checked, onChange, label, description, id }) {
  return (
    <div className="toggle-row">
      <div>
        <label htmlFor={id} className="toggle-label">{label}</label>
        {description && <p className="toggle-desc">{description}</p>}
      </div>
      <button id={id} type="button" role="switch" aria-checked={checked} className={`switch${checked ? ' is-on' : ''}`} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  )
}

export function Card({ title, subtitle, actions, children, className = '', bodyClass = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-header">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      <div className={`card-body ${bodyClass}`}>{children}</div>
    </section>
  )
}

export function MiniStat({ icon: Icon, label, value, tone = 'blue' }) {
  return (
    <div className="mini-stat">
      <span className={`mini-stat-icon tone-${tone}`}>
        <Icon size={18} />
      </span>
      <div>
        <span className="mini-stat-label">{label}</span>
        <strong className="mini-stat-value">{value}</strong>
      </div>
    </div>
  )
}
