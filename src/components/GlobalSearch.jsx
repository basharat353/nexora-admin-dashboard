import { useCallback, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Package, Search, ShoppingCart, Users, CornerDownLeft } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useClickOutside } from '../hooks/useClickOutside'
import { formatCurrency } from '../utils/format'

export default function GlobalSearch() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  const { customers, products, orders } = useData()
  const close = useCallback(() => setOpen(false), [])
  useClickOutside(ref, close, open)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    const groups = [
      {
        label: 'Customers',
        icon: Users,
        path: '/customers',
        items: customers
          .filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
          .slice(0, 4)
          .map((c) => ({ id: c.id, title: c.name, meta: c.email, q: c.name })),
      },
      {
        label: 'Products',
        icon: Package,
        path: '/products',
        items: products
          .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
          .slice(0, 4)
          .map((p) => ({ id: p.id, title: p.name, meta: `${p.category} · ${formatCurrency(p.price)}`, q: p.name })),
      },
      {
        label: 'Orders',
        icon: ShoppingCart,
        path: '/orders',
        items: orders
          .filter((o) => o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q))
          .slice(0, 4)
          .map((o) => ({ id: o.id, title: o.id, meta: `${o.customerName} · ${formatCurrency(o.amount, { cents: true })}`, q: o.id })),
      },
    ]
    return groups.filter((g) => g.items.length)
  }, [query, customers, products, orders])

  const go = (path, q) => {
    navigate(`${path}?q=${encodeURIComponent(q)}`)
    setOpen(false)
    setQuery('')
  }

  const onSubmit = (e) => {
    e.preventDefault()
    const first = results[0]
    if (first) go(first.path, first.items[0].q)
  }

  return (
    <div className="global-search" ref={ref}>
      <form onSubmit={onSubmit} role="search">
        <Search size={17} />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search customers, products, orders…"
          aria-label="Search everything"
        />
        <kbd>Enter</kbd>
      </form>
      {open && query.trim().length >= 2 && (
        <div className="dropdown search-results">
          {results.length === 0 ? (
            <p className="search-empty">No results for “{query}”</p>
          ) : (
            results.map((g) => (
              <div key={g.label} className="search-group">
                <span className="search-group-label">{g.label}</span>
                {g.items.map((item) => (
                  <button key={item.id} className="search-item" onClick={() => go(g.path, item.q)}>
                    <g.icon size={16} />
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.meta}</small>
                    </span>
                    <CornerDownLeft size={14} className="search-item-go" />
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
