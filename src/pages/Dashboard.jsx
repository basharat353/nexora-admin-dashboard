import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, Cell, PieChart, Pie, ComposedChart, Area,
} from 'recharts'
import { CalendarDays, Download, DollarSign, ShoppingCart, Users, Percent, ArrowRight } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { getRange, compareLabelFor } from '../utils/dates'
import { getKpis, timeSeries, monthlyComparison, categoryBreakdown, customerGrowth, topProducts } from '../utils/analytics'
import { formatCurrency, formatNumber, formatPercent, formatDate, greeting } from '../utils/format'
import { downloadCSV, fileStamp } from '../utils/csv'
import { CATEGORY_COLORS } from '../data/catalog'
import { StatCard, ChartTooltip, ChangePill, SERIES, useChartTheme } from '../components/charts'
import { Badge, Card, DateRangeTabs, SampleTag, Avatar } from '../components/ui'

export default function Dashboard() {
  const { orders, customers } = useData()
  const { profile } = useAuth()
  const toast = useToast()
  const chart = useChartTheme()
  const [rangeKey, setRangeKey] = useLocalStorage('dashboardRange', '30d')
  const [metric, setMetric] = useState('revenue')
  const now = useMemo(() => new Date(), [])

  const range = useMemo(() => getRange(rangeKey, now), [rangeKey, now])
  const kpis = useMemo(() => getKpis(orders, customers, range), [orders, customers, range])
  const series = useMemo(() => timeSeries(orders, customers, range), [orders, customers, range])
  const monthly = useMemo(() => monthlyComparison(orders, now, 12), [orders, now])
  const categories = useMemo(() => categoryBreakdown(orders, range.start, range.end), [orders, range])
  const growth = useMemo(() => customerGrowth(customers, now, 12), [customers, now])
  const top = useMemo(() => topProducts(orders, range.start, range.end, 5), [orders, range])
  const recent = useMemo(() => [...orders].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6), [orders])

  const categoryTotal = categories.reduce((s, c) => s + c.value, 0)
  const compare = compareLabelFor(range)
  const isRevenue = metric === 'revenue'

  const exportReport = () => {
    downloadCSV(`nexora-dashboard-${range.key}-${fileStamp()}`, series, [
      { key: 'label', label: 'Period' },
      { key: 'revenue', label: 'Revenue (USD)' },
      { key: 'prevRevenue', label: 'Previous period revenue (USD)' },
      { key: 'orders', label: 'Orders' },
      { key: 'customers', label: 'New customers' },
      { key: 'visitors', label: 'Visitors' },
      { key: 'conversion', label: 'Conversion rate (%)' },
    ])
    toast.success('Report exported', `${range.label} dashboard summary downloaded as CSV.`)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>{greeting(now)}, {profile.name.split(' ')[0]}</h1>
          <p className="date-line">
            <CalendarDays size={15} />
            {formatDate(now, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            <SampleTag />
          </p>
        </div>
        <div className="page-actions">
          <DateRangeTabs value={rangeKey} onChange={setRangeKey} />
          <button className="btn btn-primary" onClick={exportReport}>
            <Download size={16} /> Export report
          </button>
        </div>
      </div>

      <div className="grid grid-4">
        <StatCard icon={DollarSign} tone="blue" label="Total Revenue" value={formatCurrency(kpis.cur.revenue)} change={kpis.change.revenue} compareLabel={compare} data={series} dataKey="revenue" color={SERIES.blue} />
        <StatCard icon={ShoppingCart} tone="violet" label="Total Orders" value={formatNumber(kpis.cur.orders)} change={kpis.change.orders} compareLabel={compare} data={series} dataKey="orders" color={SERIES.violet} />
        <StatCard icon={Users} tone="cyan" label="New Customers" value={formatNumber(kpis.cur.customers)} change={kpis.change.customers} compareLabel={`${formatNumber(customers.length)} total · ${compare}`} data={series} dataKey="customers" color={SERIES.cyan} />
        <StatCard icon={Percent} tone="emerald" label="Conversion Rate" value={formatPercent(kpis.cur.conversion, 2)} change={kpis.change.conversion} compareLabel={`${formatNumber(kpis.cur.visitors)} visitors · ${compare}`} data={series} dataKey="conversion" color={SERIES.emerald} />
      </div>

      <div className="grid grid-main">
        <Card
          className="span-2"
          title="Revenue overview"
          subtitle={`${range.label} compared with the previous period`}
          actions={
            <div className="segmented segmented-sm">
              <button className={isRevenue ? 'is-active' : ''} onClick={() => setMetric('revenue')}>Revenue</button>
              <button className={!isRevenue ? 'is-active' : ''} onClick={() => setMetric('orders')}>Orders</button>
            </div>
          }
        >
          <div className="chart-summary">
            <strong>{isRevenue ? formatCurrency(kpis.cur.revenue) : formatNumber(kpis.cur.orders)}</strong>
            <ChangePill value={isRevenue ? kpis.change.revenue : kpis.change.orders} />
            <span className="muted">{compare}</span>
          </div>
          <div className="chart-box chart-lg">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="label" {...chart.axisProps} minTickGap={24} />
                <YAxis {...chart.axisProps} width={56} tickFormatter={(v) => (isRevenue ? formatCurrency(v, { compact: true }) : v)} />
                <Tooltip cursor={{ stroke: chart.muted }} content={<ChartTooltip formatter={(v) => (isRevenue ? formatCurrency(v) : formatNumber(v))} />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Line type="monotone" name="Current period" dataKey={isRevenue ? 'revenue' : 'orders'} stroke={SERIES.blue} strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
                <Line type="monotone" name="Previous period" dataKey={isRevenue ? 'prevRevenue' : 'prevOrders'} stroke={SERIES.violet} strokeWidth={2} strokeDasharray="5 5" dot={false} opacity={0.7} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Sales by category" subtitle={`Paid revenue · ${range.label.toLowerCase()}`}>
          <div className="donut-wrap">
            <div className="chart-box chart-donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categories} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={2} stroke="none">
                    {categories.map((c) => (
                      <Cell key={c.name} fill={CATEGORY_COLORS[c.name] || SERIES.blue} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip formatter={(v) => `${formatCurrency(v)} (${categoryTotal ? ((v / categoryTotal) * 100).toFixed(1) : 0}%)`} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <small>Total</small>
                <strong>{formatCurrency(categoryTotal, { compact: true })}</strong>
              </div>
            </div>
            <ul className="legend-list">
              {categories.map((c) => (
                <li key={c.name}>
                  <span className="legend-dot" style={{ background: CATEGORY_COLORS[c.name] }} />
                  <span className="legend-name">{c.name}</span>
                  <span className="legend-value">{categoryTotal ? ((c.value / categoryTotal) * 100).toFixed(1) : 0}%</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title="Monthly sales" subtitle="Paid revenue for the last 12 months">
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="label" {...chart.axisProps} />
                <YAxis {...chart.axisProps} width={56} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                <Tooltip cursor={{ fill: chart.cursor }} content={<ChartTooltip formatter={(v, name) => (name === 'Orders' ? formatNumber(v) : formatCurrency(v))} />} />
                <Bar dataKey="revenue" name="Revenue" radius={[6, 6, 0, 0]} maxBarSize={34}>
                  {monthly.map((m, i) => (
                    <Cell key={m.label + i} fill={i === monthly.length - 1 ? SERIES.violet : SERIES.blue} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Customer growth" subtitle="New sign-ups per month and total customers">
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={growth} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={SERIES.cyan} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={SERIES.cyan} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="label" {...chart.axisProps} />
                <YAxis yAxisId="left" {...chart.axisProps} width={36} allowDecimals={false} />
                <YAxis yAxisId="right" orientation="right" {...chart.axisProps} width={40} />
                <Tooltip cursor={{ fill: chart.cursor }} content={<ChartTooltip formatter={(v) => formatNumber(v)} />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Bar yAxisId="left" dataKey="newCustomers" name="New customers" fill={SERIES.violet} radius={[5, 5, 0, 0]} maxBarSize={22} />
                <Area yAxisId="right" type="monotone" dataKey="total" name="Total customers" stroke={SERIES.cyan} strokeWidth={2.5} fill="url(#growthFill)" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-main">
        <Card className="span-2" title="Recent orders" subtitle="Latest activity across your store" actions={<Link to="/orders" className="btn btn-ghost btn-sm">View all <ArrowRight size={15} /></Link>} bodyClass="flush">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id}>
                    <td className="mono strong">{o.id}</td>
                    <td>
                      <div className="cell-user">
                        <Avatar name={o.customerName} size={30} />
                        <span>{o.customerName}</span>
                      </div>
                    </td>
                    <td className="muted nowrap">{formatDate(o.date, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</td>
                    <td className="text-right strong">{formatCurrency(o.amount, { cents: true })}</td>
                    <td><Badge>{o.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Top products" subtitle={`By paid revenue · ${range.label.toLowerCase()}`}>
          {top.length === 0 ? (
            <p className="muted">No sales in this period.</p>
          ) : (
            <ol className="rank-list">
              {top.map((p, i) => (
                <li key={p.id}>
                  <span className="rank-num">{i + 1}</span>
                  <div className="rank-info">
                    <strong>{p.name}</strong>
                    <small>{p.category} · {formatNumber(p.units)} units</small>
                    <span className="rank-bar"><span style={{ width: `${(p.revenue / top[0].revenue) * 100}%`, background: CATEGORY_COLORS[p.category] }} /></span>
                  </div>
                  <span className="rank-value">{formatCurrency(p.revenue, { compact: true })}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  )
}
