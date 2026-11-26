import { useMemo, useState } from 'react'
import { CreditCard, Wallet, Smartphone, Landmark, Download, CircleCheck, Clock, RotateCcw, CircleX } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useSort, usePagination } from '../hooks/useTable'
import { Badge, Card, EmptyState, MiniStat, PageHeader, Pagination, SampleTag, SearchInput, SelectFilter, SortHeader } from '../components/ui'
import { formatCurrency, formatDateTime } from '../utils/format'
import { downloadCSV, fileStamp } from '../utils/csv'
import { addDays, startOfDay } from '../utils/dates'
import { PAYMENT_METHODS } from '../data/catalog'

const METHOD_ICONS = { 'Credit Card': CreditCard, PayPal: Wallet, 'Apple Pay': Smartphone, 'Bank Transfer': Landmark }
const TX_STATUSES = ['Completed', 'Pending', 'Refunded', 'Failed']

export default function Transactions() {
  const { transactions } = useData()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [method, setMethod] = useState('all')
  const [days, setDays] = useState('30')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const since = days === 'all' ? null : startOfDay(addDays(new Date(), -(Number(days) - 1)))
    return transactions.filter(
      (t) =>
        (status === 'all' || t.status === status) &&
        (method === 'all' || t.method === method) &&
        (!since || new Date(t.date) >= since) &&
        (!q || t.id.toLowerCase().includes(q) || t.orderId.toLowerCase().includes(q) || t.customerName.toLowerCase().includes(q)),
    )
  }, [transactions, query, status, method, days])

  const totals = useMemo(() => {
    const sum = (s) => filtered.filter((t) => t.status === s).reduce((acc, t) => acc + t.amount, 0)
    return { completed: sum('Completed'), pending: sum('Pending'), refunded: sum('Refunded'), failed: filtered.filter((t) => t.status === 'Failed').length }
  }, [filtered])

  const getValue = useMemo(() => (row, key) => (key === 'date' ? new Date(row.date).getTime() : row[key]), [])
  const { sorted, sortKey, sortDir, toggleSort } = useSort(filtered, 'date', 'desc', getValue)
  const pager = usePagination(sorted, 12)

  const resetPage = (fn) => (v) => {
    fn(v)
    pager.setPage(1)
  }

  const exportCsv = () => {
    downloadCSV(`nexora-transactions-${fileStamp()}`, sorted, [
      { key: 'id', label: 'Transaction ID' },
      { key: 'orderId', label: 'Order ID' },
      { key: 'customerName', label: 'Customer' },
      { label: 'Date', value: (r) => formatDateTime(r.date) },
      { key: 'method', label: 'Payment method' },
      { key: 'amount', label: 'Amount (USD)' },
      { key: 'status', label: 'Status' },
    ])
    toast.success('Export complete', `${sorted.length} transactions downloaded as CSV.`)
  }

  return (
    <div className="page">
      <PageHeader
        title="Transactions"
        subtitle={<>Payment history across all orders <SampleTag /></>}
        actions={<button className="btn btn-secondary" onClick={exportCsv}><Download size={16} /> Export CSV</button>}
      />

      <div className="grid grid-4">
        <MiniStat icon={CircleCheck} tone="emerald" label="Completed volume" value={formatCurrency(totals.completed)} />
        <MiniStat icon={Clock} tone="amber" label="Pending" value={formatCurrency(totals.pending)} />
        <MiniStat icon={RotateCcw} tone="violet" label="Refunded" value={formatCurrency(totals.refunded)} />
        <MiniStat icon={CircleX} tone="rose" label="Failed payments" value={totals.failed} />
      </div>

      <Card bodyClass="flush">
        <div className="toolbar">
          <SearchInput value={query} onChange={resetPage(setQuery)} placeholder="Search transaction, order or customer…" label="Search transactions" />
          <div className="toolbar-filters">
            <SelectFilter label="Filter by status" value={status} onChange={resetPage(setStatus)} options={[{ value: 'all', label: 'All statuses' }, ...TX_STATUSES]} />
            <SelectFilter label="Filter by method" value={method} onChange={resetPage(setMethod)} options={[{ value: 'all', label: 'All methods' }, ...PAYMENT_METHODS]} />
            <SelectFilter label="Filter by date" value={days} onChange={resetPage(setDays)} options={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }, { value: 'all', label: 'All time' }]} />
          </div>
        </div>

        {pager.total === 0 ? (
          <EmptyState icon={CreditCard} title="No transactions found" message="Try another filter or date range." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <SortHeader label="Transaction ID" sortKey="id" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Customer" sortKey="customerName" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Date" sortKey="date" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Method" sortKey="method" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Amount" sortKey="amount" current={sortKey} dir={sortDir} onSort={toggleSort} align="right" />
                  <SortHeader label="Status" sortKey="status" current={sortKey} dir={sortDir} onSort={toggleSort} />
                </tr>
              </thead>
              <tbody>
                {pager.pageRows.map((t) => {
                  const Icon = METHOD_ICONS[t.method] || CreditCard
                  return (
                    <tr key={t.id}>
                      <td>
                        <strong className="mono">{t.id}</strong>
                        <small className="block muted mono">{t.orderId}</small>
                      </td>
                      <td>{t.customerName}</td>
                      <td className="muted nowrap">{formatDateTime(t.date)}</td>
                      <td>
                        <span className="method"><span className="method-icon"><Icon size={15} /></span>{t.method}</span>
                      </td>
                      <td className={`text-right strong${t.status === 'Refunded' ? ' muted strike' : ''}`}>{formatCurrency(t.amount, { cents: true })}</td>
                      <td><Badge>{t.status}</Badge></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={pager.page} totalPages={pager.totalPages} onChange={pager.setPage} total={pager.total} pageSize={pager.pageSize} />
      </Card>
    </div>
  )
}
