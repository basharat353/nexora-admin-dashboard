import { useMemo } from 'react'
import { ResponsiveContainer, AreaChart, Area } from 'recharts'
import { FileSpreadsheet, ShoppingCart, Users, DollarSign, Download, FileDown } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { getRange } from '../utils/dates'
import { inRange, timeSeries, pctChange } from '../utils/analytics'
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../utils/format'
import { downloadCSV, fileStamp } from '../utils/csv'
import { DateRangeTabs, PageHeader, SampleTag, Badge } from '../components/ui'
import { SERIES } from '../components/charts'

function ReportCard({ icon: Icon, tone, title, description, stats, columns, rows, onDownload, children }) {
  return (
    <section className="card report-card">
      <header className="report-head">
        <span className={`stat-icon tone-${tone}`}><Icon size={20} /></span>
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </header>
      <div className="report-stats">
        {stats.map((s) => (
          <div key={s.label}>
            <small>{s.label}</small>
            <strong>{s.value}</strong>
          </div>
        ))}
      </div>
      {children}
      <div className="table-wrap report-preview">
        <table className="table table-compact">
          <thead>
            <tr>{columns.map((c) => <th key={c.label} className={c.align === 'right' ? 'text-right' : undefined}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="muted">No records in this period.</td></tr>
            ) : (
              rows.slice(0, 5).map((r, i) => (
                <tr key={i}>
                  {columns.map((c) => <td key={c.label} className={c.align === 'right' ? 'text-right' : undefined}>{c.render ? c.render(r) : r[c.key]}</td>)}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <footer className="report-foot">
        <span className="muted">Preview of {Math.min(5, rows.length)} of {formatNumber(rows.length)} rows</span>
        <button className="btn btn-primary btn-sm" onClick={onDownload} disabled={!rows.length}>
          <Download size={15} /> Export CSV
        </button>
      </footer>
    </section>
  )
}

export default function Reports() {
  const { orders, customers } = useData()
  const toast = useToast()
  const [rangeKey, setRangeKey] = useLocalStorage('reportsRange', '30d')
  const range = useMemo(() => getRange(rangeKey), [rangeKey])

  const salesRows = useMemo(
    () => orders.filter((o) => inRange(o.date, range.start, range.end)).sort((a, b) => new Date(b.date) - new Date(a.date)),
    [orders, range],
  )
  const customerRows = useMemo(
    () => customers.filter((c) => inRange(c.joined, range.start, range.end)).sort((a, b) => new Date(b.joined) - new Date(a.joined)),
    [customers, range],
  )
  const revenueRows = useMemo(
    () =>
      timeSeries(orders, customers, range).map((r) => ({
        ...r,
        aov: r.orders ? Math.round(r.revenue / r.orders) : 0,
        change: Number(pctChange(r.revenue, r.prevRevenue).toFixed(1)),
      })),
    [orders, customers, range],
  )

  const salesTotal = salesRows.filter((o) => o.paymentStatus === 'Paid').reduce((s, o) => s + o.amount, 0)
  const revenueTotal = revenueRows.reduce((s, r) => s + r.revenue, 0)
  const prevTotal = revenueRows.reduce((s, r) => s + r.prevRevenue, 0)
  const tag = `${range.key}-${fileStamp()}`

  const reports = {
    sales: {
      file: `nexora-sales-report-${tag}`,
      rows: salesRows,
      columns: [
        { key: 'id', label: 'Order ID' },
        { label: 'Date', value: (r) => formatDateTime(r.date) },
        { key: 'customerName', label: 'Customer' },
        { label: 'Items', value: (r) => r.items.map((i) => `${i.name} x${i.qty}`).join('; ') },
        { key: 'subtotal', label: 'Subtotal (USD)' },
        { key: 'tax', label: 'Tax (USD)' },
        { key: 'shipping', label: 'Shipping (USD)' },
        { key: 'amount', label: 'Total (USD)' },
        { key: 'paymentMethod', label: 'Payment method' },
        { key: 'paymentStatus', label: 'Payment status' },
        { key: 'status', label: 'Order status' },
      ],
    },
    customers: {
      file: `nexora-customer-report-${tag}`,
      rows: customerRows,
      columns: [
        { key: 'id', label: 'Customer ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'location', label: 'Location' },
        { key: 'channel', label: 'Acquisition channel' },
        { key: 'status', label: 'Status' },
        { label: 'Registered', value: (r) => formatDate(r.joined) },
        { key: 'totalOrders', label: 'Total orders' },
        { key: 'totalSpent', label: 'Total spent (USD)' },
      ],
    },
    revenue: {
      file: `nexora-revenue-report-${tag}`,
      rows: revenueRows,
      columns: [
        { key: 'label', label: 'Period starting' },
        { key: 'revenue', label: 'Revenue (USD)' },
        { key: 'orders', label: 'Orders' },
        { key: 'aov', label: 'Avg order value (USD)' },
        { key: 'prevRevenue', label: 'Previous period revenue (USD)' },
        { key: 'change', label: 'Change (%)' },
      ],
    },
  }

  const download = (key, label) => {
    const r = reports[key]
    downloadCSV(r.file, r.rows, r.columns)
    toast.success(`${label} exported`, `${formatNumber(r.rows.length)} rows downloaded as CSV.`)
  }

  const downloadAll = () => {
    downloadCSV(reports.sales.file, reports.sales.rows, reports.sales.columns)
    setTimeout(() => downloadCSV(reports.customers.file, reports.customers.rows, reports.customers.columns), 300)
    setTimeout(() => downloadCSV(reports.revenue.file, reports.revenue.rows, reports.revenue.columns), 600)
    toast.success('All reports exported', 'Three CSV files are downloading. Your browser may ask to allow multiple downloads.')
  }

  return (
    <div className="page">
      <PageHeader
        title="Reports"
        subtitle={<>Download sales, customer and revenue reports · {range.label} <SampleTag /></>}
        actions={
          <>
            <DateRangeTabs value={rangeKey} onChange={setRangeKey} />
            <button className="btn btn-primary" onClick={downloadAll}><FileDown size={16} /> Export all</button>
          </>
        }
      />

      <div className="callout callout-info">
        <FileSpreadsheet size={18} />
        <span>Reports are generated from the sample data stored in this browser and open in Excel, Google Sheets or Numbers.</span>
      </div>

      <div className="grid grid-3 reports-grid">
        <ReportCard
          icon={ShoppingCart}
          tone="blue"
          title="Sales report"
          description="Every order in the period with items, totals and statuses."
          stats={[
            { label: 'Orders', value: formatNumber(salesRows.length) },
            { label: 'Paid sales', value: formatCurrency(salesTotal, { compact: true }) },
          ]}
          rows={salesRows}
          columns={[
            { label: 'Order', render: (r) => <span className="mono">{r.id}</span> },
            { label: 'Customer', key: 'customerName' },
            { label: 'Total', align: 'right', render: (r) => formatCurrency(r.amount) },
          ]}
          onDownload={() => download('sales', 'Sales report')}
        />
        <ReportCard
          icon={Users}
          tone="violet"
          title="Customer report"
          description="Customers who registered in the period and their lifetime value."
          stats={[
            { label: 'New customers', value: formatNumber(customerRows.length) },
            { label: 'Active', value: formatNumber(customerRows.filter((c) => c.status === 'Active').length) },
          ]}
          rows={customerRows}
          columns={[
            { label: 'Name', key: 'name' },
            { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            { label: 'Joined', align: 'right', render: (r) => formatDate(r.joined, { month: 'short', day: 'numeric' }) },
          ]}
          onDownload={() => download('customers', 'Customer report')}
        />
        <ReportCard
          icon={DollarSign}
          tone="emerald"
          title="Revenue report"
          description="Revenue per period with order volume and change vs the prior period."
          stats={[
            { label: 'Revenue', value: formatCurrency(revenueTotal, { compact: true }) },
            { label: 'vs prior', value: `${pctChange(revenueTotal, prevTotal) >= 0 ? '+' : ''}${pctChange(revenueTotal, prevTotal).toFixed(1)}%` },
          ]}
          rows={[...revenueRows].reverse()}
          columns={[
            { label: 'Period', key: 'label' },
            { label: 'Orders', align: 'right', key: 'orders' },
            { label: 'Revenue', align: 'right', render: (r) => formatCurrency(r.revenue) },
          ]}
          onDownload={() => download('revenue', 'Revenue report')}
        >
          <div className="report-spark" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueRows} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="reportFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={SERIES.emerald} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={SERIES.emerald} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="revenue" stroke={SERIES.emerald} strokeWidth={2} fill="url(#reportFill)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ReportCard>
      </div>
    </div>
  )
}
