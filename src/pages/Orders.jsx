import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Eye, Download, MapPin, Mail, CreditCard, Check } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useSort, usePagination } from '../hooks/useTable'
import Modal from '../components/Modal'
import ProductThumb from '../components/ProductThumb'
import { Avatar, Badge, Card, EmptyState, PageHeader, Pagination, SampleTag, SearchInput, SelectFilter, SortHeader } from '../components/ui'
import { formatCurrency, formatDate, formatDateTime } from '../utils/format'
import { downloadCSV, fileStamp } from '../utils/csv'
import { addDays, startOfDay } from '../utils/dates'
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../data/catalog'

const DATE_FILTERS = [
  { value: 'all', label: 'All time' },
  { value: '1', label: 'Today' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
]

const STEPS = ['Pending', 'Processing', 'Shipped', 'Delivered']

function OrderDetails({ order, onClose, onStatus }) {
  const currentStep = STEPS.indexOf(order.status)
  return (
    <Modal open onClose={onClose} size="lg" title={`Order ${order.id}`} subtitle={`Placed ${formatDateTime(order.date)}`}
      footer={
        <>
          <label className="inline-label" htmlFor="detail-status">Update status</label>
          <select id="detail-status" className="select select-sm" value={order.status} onChange={(e) => onStatus(order, e.target.value)}>
            {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </>
      }
    >
      {order.status === 'Cancelled' ? (
        <div className="callout callout-danger">This order was cancelled. Payment status: <strong>{order.paymentStatus}</strong>.</div>
      ) : (
        <ol className="stepper">
          {STEPS.map((s, i) => (
            <li key={s} className={i <= currentStep ? 'is-done' : ''}>
              <span className="step-dot">{i <= currentStep ? <Check size={12} /> : i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="detail-grid">
        <div className="detail-block">
          <h4>Customer</h4>
          <div className="cell-user">
            <Avatar name={order.customerName} size={40} />
            <div>
              <strong>{order.customerName}</strong>
              <small>{order.customerId}</small>
            </div>
          </div>
          <p className="detail-line"><Mail size={14} /> {order.customerEmail}</p>
          <p className="detail-line"><MapPin size={14} /> {order.shippingAddress}</p>
        </div>
        <div className="detail-block">
          <h4>Payment</h4>
          <p className="detail-line"><CreditCard size={14} /> {order.paymentMethod}</p>
          <p className="detail-line">Payment status: <Badge>{order.paymentStatus}</Badge></p>
          <p className="detail-line">Order status: <Badge>{order.status}</Badge></p>
        </div>
      </div>

      <h4 className="detail-heading">Items</h4>
      <ul className="order-items">
        {order.items.map((it) => (
          <li key={it.productId}>
            <ProductThumb product={it} size={40} />
            <div>
              <strong>{it.name}</strong>
              <small>{it.category} · {formatCurrency(it.price)} × {it.qty}</small>
            </div>
            <span className="strong">{formatCurrency(it.price * it.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="totals">
        <div><dt>Subtotal</dt><dd>{formatCurrency(order.subtotal, { cents: true })}</dd></div>
        <div><dt>Shipping</dt><dd>{order.shipping ? formatCurrency(order.shipping, { cents: true }) : 'Free'}</dd></div>
        <div><dt>Tax (8%)</dt><dd>{formatCurrency(order.tax, { cents: true })}</dd></div>
        <div className="totals-grand"><dt>Total</dt><dd>{formatCurrency(order.amount, { cents: true })}</dd></div>
      </dl>
    </Modal>
  )
}

export default function Orders() {
  const { orders, updateOrder } = useData()
  const toast = useToast()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [tab, setTab] = useState('all')
  const [payment, setPayment] = useState('all')
  const [days, setDays] = useState('all')
  const [viewingId, setViewingId] = useState(null)

  const counts = useMemo(() => {
    const c = { all: orders.length }
    ORDER_STATUSES.forEach((s) => (c[s] = 0))
    orders.forEach((o) => (c[o.status] += 1))
    return c
  }, [orders])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const since = days === 'all' ? null : startOfDay(addDays(new Date(), -(Number(days) - 1)))
    return orders.filter(
      (o) =>
        (tab === 'all' || o.status === tab) &&
        (payment === 'all' || o.paymentStatus === payment) &&
        (!since || new Date(o.date) >= since) &&
        (!q || o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.customerEmail.toLowerCase().includes(q)),
    )
  }, [orders, query, tab, payment, days])

  const getValue = useMemo(() => (row, key) => (key === 'date' ? new Date(row.date).getTime() : row[key]), [])
  const { sorted, sortKey, sortDir, toggleSort } = useSort(filtered, 'date', 'desc', getValue)
  const pager = usePagination(sorted, 10)
  const viewing = orders.find((o) => o.id === viewingId)

  const resetPage = (fn) => (v) => {
    fn(v)
    pager.setPage(1)
  }

  const changeStatus = (order, status) => {
    if (order.status === status) return
    updateOrder(order.id, { status })
    toast.success('Order status updated', `${order.id} is now ${status}.`)
  }

  const exportCsv = () => {
    downloadCSV(`nexora-orders-${fileStamp()}`, sorted, [
      { key: 'id', label: 'Order ID' },
      { key: 'customerName', label: 'Customer' },
      { key: 'customerEmail', label: 'Email' },
      { label: 'Date', value: (r) => formatDateTime(r.date) },
      { label: 'Items', value: (r) => r.items.reduce((s, i) => s + i.qty, 0) },
      { key: 'amount', label: 'Amount (USD)' },
      { key: 'paymentMethod', label: 'Payment method' },
      { key: 'paymentStatus', label: 'Payment status' },
      { key: 'status', label: 'Order status' },
    ])
    toast.success('Export complete', `${sorted.length} orders downloaded as CSV.`)
  }

  return (
    <div className="page">
      <PageHeader
        title="Orders"
        subtitle={<>Track and fulfil customer orders <SampleTag /></>}
        actions={<button className="btn btn-secondary" onClick={exportCsv}><Download size={16} /> Export CSV</button>}
      />

      <div className="tabs" role="tablist" aria-label="Order status">
        {['all', ...ORDER_STATUSES].map((s) => (
          <button key={s} role="tab" aria-selected={tab === s} className={`tab${tab === s ? ' is-active' : ''}`} onClick={() => resetPage(setTab)(s)}>
            {s === 'all' ? 'All orders' : s}
            <span className="tab-count">{counts[s]}</span>
          </button>
        ))}
      </div>

      <Card bodyClass="flush">
        <div className="toolbar">
          <SearchInput value={query} onChange={resetPage(setQuery)} placeholder="Search order ID, customer or email…" label="Search orders" />
          <div className="toolbar-filters">
            <SelectFilter label="Filter by payment" value={payment} onChange={resetPage(setPayment)} options={[{ value: 'all', label: 'All payments' }, ...PAYMENT_STATUSES]} />
            <SelectFilter label="Filter by date" value={days} onChange={resetPage(setDays)} options={DATE_FILTERS} />
          </div>
        </div>

        {pager.total === 0 ? (
          <EmptyState title="No orders found" message="Try changing the filters or search term." action={<button className="btn btn-secondary" onClick={() => { setQuery(''); setTab('all'); setPayment('all'); setDays('all') }}>Clear filters</button>} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <SortHeader label="Order ID" sortKey="id" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Customer" sortKey="customerName" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Date" sortKey="date" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Amount" sortKey="amount" current={sortKey} dir={sortDir} onSort={toggleSort} align="right" />
                  <th>Payment</th>
                  <th>Order status</th>
                  <th className="text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {pager.pageRows.map((o) => (
                  <tr key={o.id}>
                    <td className="mono strong">{o.id}</td>
                    <td>
                      <div className="cell-user">
                        <Avatar name={o.customerName} size={32} />
                        <div>
                          <strong>{o.customerName}</strong>
                          <small>{o.items.reduce((s, i) => s + i.qty, 0)} item(s)</small>
                        </div>
                      </div>
                    </td>
                    <td className="muted nowrap">{formatDate(o.date)}</td>
                    <td className="text-right strong">{formatCurrency(o.amount, { cents: true })}</td>
                    <td><Badge>{o.paymentStatus}</Badge></td>
                    <td>
                      <select className={`status-select status-${o.status.toLowerCase()}`} value={o.status} onChange={(e) => changeStatus(o, e.target.value)} aria-label={`Status for ${o.id}`}>
                        {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="text-right">
                      <button className="btn btn-ghost btn-sm" onClick={() => setViewingId(o.id)}>
                        <Eye size={15} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={pager.page} totalPages={pager.totalPages} onChange={pager.setPage} total={pager.total} pageSize={pager.pageSize} />
      </Card>

      {viewing && <OrderDetails order={viewing} onClose={() => setViewingId(null)} onStatus={changeStatus} />}
    </div>
  )
}
