import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { formatChange } from '../utils/format'

export const SERIES = {
  blue: '#4f6bff',
  violet: '#8b5cf6',
  cyan: '#06b6d4',
  amber: '#f59e0b',
  emerald: '#10b981',
  rose: '#f43f5e',
}

// Concrete colours for Recharts axes/grids (SVG attributes cannot read CSS variables reliably).
export function useChartTheme() {
  const { theme } = useTheme()
  const dark = theme === 'dark'
  return {
    grid: dark ? '#222c45' : '#edf0f6',
    axis: dark ? '#7d89a6' : '#8a93a6',
    cursor: dark ? 'rgba(124, 140, 255, 0.08)' : 'rgba(79, 107, 255, 0.06)',
    muted: dark ? '#2f3a57' : '#dfe4ee',
    surface: dark ? '#121a2e' : '#ffffff',
    axisProps: {
      tick: { fill: dark ? '#7d89a6' : '#8a93a6', fontSize: 12 },
      axisLine: false,
      tickLine: false,
    },
  }
}

export function ChartTooltip({ active, payload, label, formatter = (v) => v, labelFormatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      {label !== undefined && <div className="chart-tooltip-label">{labelFormatter ? labelFormatter(label) : label}</div>}
      {payload.map((p) => (
        <div key={p.dataKey ?? p.name} className="chart-tooltip-row">
          <span className="chart-tooltip-dot" style={{ background: p.color || p.payload?.fill }} />
          <span className="chart-tooltip-name">{p.name}</span>
          <strong>{formatter(p.value, p.name, p)}</strong>
        </div>
      ))}
    </div>
  )
}

export function ChangePill({ value, inverse = false }) {
  const up = value >= 0
  const good = inverse ? !up : up
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span className={`change-pill ${good ? 'is-up' : 'is-down'}`}>
      <Icon size={13} />
      {formatChange(value)}
    </span>
  )
}

export function StatCard({ icon: Icon, label, value, change, compareLabel, data, dataKey, color = SERIES.blue, tone = 'blue' }) {
  const gradientId = `spark-${dataKey}-${tone}`
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className={`stat-icon tone-${tone}`}>
          <Icon size={20} />
        </span>
        <ChangePill value={change} />
      </div>
      <span className="stat-label">{label}</span>
      <div className="stat-bottom">
        <strong className="stat-value">{value}</strong>
        {data?.length > 1 && (
          <div className="stat-spark" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} isAnimationActive={false} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      <span className="stat-compare">{compareLabel}</span>
    </article>
  )
}
