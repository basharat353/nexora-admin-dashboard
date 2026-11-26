import { useMemo, useState } from 'react'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell,
} from 'recharts'
import { DollarSign, Receipt, Eye, Percent, UserPlus, Download } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { getRange, compareLabelFor } from '../utils/dates'
import { getKpis, timeSeries, monthlyComparison, categoryBreakdown, channelAcquisition, topProducts } from '../utils/analytics'
import { formatCurrency, formatNumber, formatPercent } from '../utils/format'
import { downloadCSV, fileStamp } from '../utils/csv'
import { CATEGORY_COLORS, CHANNELS, CHANNEL_COLORS } from '../data/catalog'
import { ChartTooltip, ChangePill, SERIES, useChartTheme } from '../components/charts'
import { Card, DateRangeTabs, PageHeader, SampleTag } from '../components/ui'

function KpiTile({ icon: Icon, tone, label, value, change, inverse }) {
  return (
    <div className="kpi-tile">
      <span className={`mini-stat-icon tone-${tone}`}><Icon size={18} /></span>
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      <ChangePill value={change} inverse={inverse} />
    </div>
  )
}

export default function Analytics() {
  const { orders, customers } = useData()
  const toast = useToast()
  const chart = useChartTheme()
  const [rangeKey, setRangeKey] = useLocalStorage('analyticsRange', '90d')
  const [trendMetric, setTrendMetric] = useState('revenue')
  const now = useMemo(() => new Date(), [])

  const range = useMemo(() => getRange(rangeKey, now), [rangeKey, now])
  const kpis = useMemo(() => getKpis(orders, customers, range), [orders, customers, range])
  const series = useMemo(() => timeSeries(orders, customers, range), [orders, customers, range])
  const acquisitionMonths = rangeKey === '12m' ? 12 : rangeKey === '90d' ? 6 : 3
  const acquisition = useMemo(() => channelAcquisition(customers, now, acquisitionMonths), [customers, now, acquisitionMonths])
  const categories = useMemo(() => categoryBreakdown(orders, range.start, range.end), [orders, range])
  const prevCategories = useMemo(() => categoryBreakdown(orders, range.prevStart, range.prevEnd), [orders, range])
  const products = useMemo(() => topProducts(orders, range.start, range.end, 8), [orders, range])
  const monthly = useMemo(() => monthlyComparison(orders, now, 12), [orders, now])

  const channelTotals = CHANNELS.map((ch) => ({ name: ch, value: acquisition.reduce((s, r) => s + r[ch], 0) }))
  const channelSum = channelTotals.reduce((s, c) => s + c.value, 0)
  const categoryTotal = categories.reduce((s, c) => s + c.value, 0)
  const thisYear = monthly.reduce((s, m) => s + m.revenue, 0)
  const lastYear = monthly.reduce((s, m) => s + m.lastYear, 0)
  const compare = compareLabelFor(range)

  const trend = {
    revenue: { key: 'revenue', prev: 'prevRevenue', name: 'Revenue', fmt: (v) => formatCurrency(v), axis: (v) => formatCurrency(v, { compact: true }) },
    orders: { key: 'orders', prev: 'prevOrders', name: 'Orders', fmt: formatNumber, axis: (v) => v },
  }[trendMetric]

  const exportAnalytics = () => {
    downloadCSV(`nexora-category-performance-${range.key}-${fileStamp()}`, categories, [
      { key: 'name', label: 'Category' },
      { key: 'value', label: 'Revenue (USD)' },
      { key: 'units', label: 'Units sold' },
      { key: 'orders', label: 'Orders' },
      { label: 'Share (%)', value: (r) => (categoryTotal ? ((r.value / categoryTotal) * 100).toFixed(1) : 0) },
    ])
    toast.success('Export complete', 'Category performance downloaded as CSV.')
  }

  return (
    <div className="page">
      <PageHeader
        title="Analytics"
        subtitle={<>Detailed business performance · {range.label} <SampleTag /></>}
        actions={
          <>
            <DateRangeTabs value={rangeKey} onChange={setRangeKey} />
            <button className="btn btn-secondary" onClick={exportAnalytics}>
              <Download size={16} /> Export
            </button>
          </>
        }
      />

      <div className="grid grid-5">
        <KpiTile icon={DollarSign} tone="blue" label="Revenue" value={formatCurrency(kpis.cur.revenue)} change={kpis.change.revenue} />
        <KpiTile icon={Receipt} tone="violet" label="Avg. order value" value={formatCurrency(kpis.cur.aov)} change={kpis.change.aov} />
        <KpiTile icon={Eye} tone="cyan" label="Visitors" value={formatNumber(kpis.cur.visitors)} change={kpis.change.visitors} />
        <KpiTile icon={Percent} tone="emerald" label="Conversion" value={formatPercent(kpis.cur.conversion, 2)} change={kpis.change.conversion} />
        <KpiTile icon={UserPlus} tone="amber" label="New customers" value={formatNumber(kpis.cur.customers)} change={kpis.change.customers} />
      </div>

      <Card
        title="Revenue trends"
        subtitle={`${range.label} · ${compare}`}
        actions={
          <div className="segmented segmented-sm">
            <button className={trendMetric === 'revenue' ? 'is-active' : ''} onClick={() => setTrendMetric('revenue')}>Revenue</button>
            <button className={trendMetric === 'orders' ? 'is-active' : ''} onClick={() => setTrendMetric('orders')}>Orders</button>
          </div>
        }
      >
        <div className="chart-box chart-lg">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SERIES.blue} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={SERIES.blue} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={chart.grid} vertical={false} />
              <XAxis dataKey="label" {...chart.axisProps} minTickGap={24} />
              <YAxis {...chart.axisProps} width={56} tickFormatter={trend.axis} />
              <Tooltip cursor={{ stroke: chart.muted }} content={<ChartTooltip formatter={trend.fmt} />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Area type="monotone" dataKey={trend.prev} name="Previous period" stroke={SERIES.violet} strokeDasharray="5 5" strokeWidth={2} fill="none" />
              <Area type="monotone" dataKey={trend.key} name={`${trend.name} (current)`} stroke={SERIES.blue} strokeWidth={2.5} fill="url(#trendFill)" activeDot={{ r: 5, strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-main">
        <Card className="span-2" title="Customer acquisition" subtitle={`New customers by channel · last ${acquisitionMonths} months`}>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={acquisition} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="label" {...chart.axisProps} />
                <YAxis {...chart.axisProps} width={32} allowDecimals={false} />
                <Tooltip cursor={{ fill: chart.cursor }} content={<ChartTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                {CHANNELS.map((ch, i) => (
                  <Bar key={ch} dataKey={ch} stackId="a" fill={CHANNEL_COLORS[ch]} maxBarSize={40} radius={i === CHANNELS.length - 1 ? [5, 5, 0, 0] : 0} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Channel mix" subtitle={`${formatNumber(channelSum)} customers acquired`}>
          <ul className="channel-list">
            {channelTotals.map((c) => {
              const share = channelSum ? (c.value / channelSum) * 100 : 0
              return (
                <li key={c.name}>
                  <div className="channel-row">
                    <span><span className="legend-dot" style={{ background: CHANNEL_COLORS[c.name] }} />{c.name}</span>
                    <strong>{formatNumber(c.value)} <small>({share.toFixed(0)}%)</small></strong>
                  </div>
                  <span className="progress"><span style={{ width: `${share}%`, background: CHANNEL_COLORS[c.name] }} /></span>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title="Sales performance" subtitle={`Top products by paid revenue · ${range.label.toLowerCase()}`}>
          <div className="chart-box chart-tall">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={products} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chart.grid} horizontal={false} />
                <XAxis type="number" {...chart.axisProps} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                <YAxis type="category" dataKey="name" {...chart.axisProps} width={130} tickFormatter={(v) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)} />
                <Tooltip cursor={{ fill: chart.cursor }} content={<ChartTooltip formatter={(v) => formatCurrency(v)} />} />
                <Bar dataKey="revenue" name="Revenue" radius={[0, 6, 6, 0]} maxBarSize={20}>
                  {products.map((p) => (
                    <Cell key={p.id} fill={CATEGORY_COLORS[p.category]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Conversion performance" subtitle="Visitors and conversion rate over time">
          <div className="chart-box chart-tall">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={series} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="label" {...chart.axisProps} minTickGap={24} />
                <YAxis yAxisId="v" {...chart.axisProps} width={44} tickFormatter={(v) => formatNumber(v, { compact: true })} />
                <YAxis yAxisId="c" orientation="right" {...chart.axisProps} width={44} tickFormatter={(v) => `${v}%`} />
                <Tooltip cursor={{ fill: chart.cursor }} content={<ChartTooltip formatter={(v, name) => (name === 'Conversion' ? `${v}%` : formatNumber(v))} />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Bar yAxisId="v" dataKey="visitors" name="Visitors" fill={chart.muted} radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Line yAxisId="c" type="monotone" dataKey="conversion" name="Conversion" stroke={SERIES.emerald} strokeWidth={2.5} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title="Category performance" subtitle="Revenue by category vs previous period" bodyClass="flush">
          <div className="table-wrap">
            <table className="table table-fit">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="text-right">Revenue</th>
                  <th className="text-right">Units</th>
                  <th>Share</th>
                  <th className="text-right">Change</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => {
                  const prev = prevCategories.find((p) => p.name === c.name)?.value || 0
                  const change = prev ? ((c.value - prev) / prev) * 100 : 0
                  const share = categoryTotal ? (c.value / categoryTotal) * 100 : 0
                  return (
                    <tr key={c.name}>
                      <td><span className="legend-dot" style={{ background: CATEGORY_COLORS[c.name] }} /> <strong>{c.name}</strong></td>
                      <td className="text-right strong">{formatCurrency(c.value)}</td>
                      <td className="text-right">{formatNumber(c.units)}</td>
                      <td>
                        <div className="share-cell">
                          <span className="progress"><span style={{ width: `${share}%`, background: CATEGORY_COLORS[c.name] }} /></span>
                          <small>{share.toFixed(1)}%</small>
                        </div>
                      </td>
                      <td className="text-right"><ChangePill value={change} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card
          title="Monthly comparison"
          subtitle="Last 12 months vs the same months a year earlier"
          actions={<ChangePill value={lastYear ? ((thisYear - lastYear) / lastYear) * 100 : 0} />}
        >
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="label" {...chart.axisProps} />
                <YAxis {...chart.axisProps} width={56} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                <Tooltip cursor={{ stroke: chart.muted }} content={<ChartTooltip formatter={(v) => formatCurrency(v)} />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Line type="monotone" dataKey="revenue" name="This year" stroke={SERIES.blue} strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="lastYear" name="Previous year" stroke={SERIES.amber} strokeWidth={2} strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}
