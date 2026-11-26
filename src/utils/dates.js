export const DAY_MS = 24 * 60 * 60 * 1000

export const startOfDay = (d) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export const endOfDay = (d) => {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x
}

export const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const addMonths = (d, n) => {
  const x = new Date(d)
  const day = x.getDate()
  x.setDate(1)
  x.setMonth(x.getMonth() + n)
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()
  x.setDate(Math.min(day, last))
  return x
}

export const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1)
export const endOfMonth = (d) => endOfDay(new Date(d.getFullYear(), d.getMonth() + 1, 0))

export const toDateKey = (d) => {
  const x = new Date(d)
  const m = String(x.getMonth() + 1).padStart(2, '0')
  const day = String(x.getDate()).padStart(2, '0')
  return `${x.getFullYear()}-${m}-${day}`
}

export const DATE_RANGES = [
  { key: '7d', label: 'Last 7 days', short: '7D', days: 7, bucket: 'day' },
  { key: '30d', label: 'Last 30 days', short: '30D', days: 30, bucket: 'day' },
  { key: '90d', label: 'Last 90 days', short: '90D', days: 90, bucket: 'week' },
  { key: '12m', label: 'Last 12 months', short: '12M', days: 365, bucket: 'month' },
]

export function getRange(key, now = new Date()) {
  const r = DATE_RANGES.find((x) => x.key === key) || DATE_RANGES[1]
  const end = endOfDay(now)
  if (r.bucket === 'month') {
    const start = startOfMonth(addMonths(now, -11))
    const prevStart = addMonths(start, -12)
    return { ...r, start, end, prevStart, prevEnd: new Date(start.getTime() - 1) }
  }
  const start = startOfDay(addDays(now, -(r.days - 1)))
  const prevStart = addDays(start, -r.days)
  const prevEnd = new Date(start.getTime() - 1)
  return { ...r, start, end, prevStart, prevEnd }
}

const fmt = (d, opts) => new Intl.DateTimeFormat('en-US', opts).format(d)

// Split a date window into chart buckets (days, weeks or months).
export function makeBuckets(start, end, bucket) {
  const out = []
  if (bucket === 'month') {
    let cur = startOfMonth(start)
    while (cur <= end) {
      const bEnd = endOfMonth(cur)
      out.push({ start: cur, end: bEnd < end ? bEnd : end, label: fmt(cur, { month: 'short' }) })
      cur = addMonths(cur, 1)
    }
    return out
  }
  const step = bucket === 'week' ? 7 : 1
  let cur = startOfDay(start)
  while (cur <= end) {
    const next = addDays(cur, step)
    const bEnd = new Date(Math.min(next.getTime() - 1, end.getTime()))
    out.push({ start: cur, end: bEnd, label: fmt(cur, { month: 'short', day: 'numeric' }) })
    cur = next
  }
  return out
}

export function bucketIndex(buckets, iso) {
  const t = new Date(iso).getTime()
  for (let i = 0; i < buckets.length; i++) {
    if (t >= buckets[i].start.getTime() && t <= buckets[i].end.getTime()) return i
  }
  return -1
}

export const compareLabelFor = (range) =>
  range.key === '12m' ? 'vs previous 12 months' : `vs previous ${range.days} days`
