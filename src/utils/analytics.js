import { createRng, hashString } from './random'
import { addMonths, endOfMonth, makeBuckets, bucketIndex, startOfMonth, toDateKey, DAY_MS } from './dates'
import { CATEGORIES, CHANNELS } from '../data/catalog'

export const isPaid = (o) => o.paymentStatus === 'Paid'

export const inRange = (iso, start, end) => {
  const t = new Date(iso).getTime()
  return t >= start.getTime() && t <= end.getTime()
}

export const pctChange = (cur, prev) => {
  if (!prev) return cur ? 100 : 0
  return ((cur - prev) / prev) * 100
}

// Deterministic SAMPLE website visitors per day (used for conversion rate).
export function visitorsOn(date) {
  const key = toDateKey(date)
  const rng = createRng(hashString(key))
  const d = new Date(date)
  const dayNumber = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS)
  const base = 80 + Math.max(0, dayNumber - 20089) * 0.06
  const weekday = d.getDay()
  const weekly = weekday === 0 || weekday === 6 ? 0.78 : 1
  return Math.round(base * weekly * (0.85 + rng() * 0.3))
}

export function visitorsBetween(start, end) {
  let total = 0
  const cur = new Date(start)
  cur.setHours(12, 0, 0, 0)
  while (cur <= end) {
    total += visitorsOn(cur)
    cur.setDate(cur.getDate() + 1)
  }
  return total
}

export function summarize(orders, customers, start, end) {
  const inWindow = orders.filter((o) => inRange(o.date, start, end))
  const paid = inWindow.filter(isPaid)
  const revenue = paid.reduce((s, o) => s + o.amount, 0)
  const visitors = visitorsBetween(start, end)
  return {
    revenue,
    orders: inWindow.length,
    paidOrders: paid.length,
    customers: customers.filter((c) => inRange(c.joined, start, end)).length,
    visitors,
    conversion: visitors ? (inWindow.length / visitors) * 100 : 0,
    aov: paid.length ? revenue / paid.length : 0,
  }
}

export function getKpis(orders, customers, range) {
  const cur = summarize(orders, customers, range.start, range.end)
  const prev = summarize(orders, customers, range.prevStart, range.prevEnd)
  const change = {}
  Object.keys(cur).forEach((k) => {
    change[k] = pctChange(cur[k], prev[k])
  })
  return { cur, prev, change }
}

// Time series for the selected range, aligned with the previous period.
export function timeSeries(orders, customers, range) {
  const buckets = makeBuckets(range.start, range.end, range.bucket)
  const prevBuckets = makeBuckets(range.prevStart, range.prevEnd, range.bucket)
  const rows = buckets.map((b) => ({
    label: b.label,
    start: b.start,
    revenue: 0,
    prevRevenue: 0,
    orders: 0,
    prevOrders: 0,
    customers: 0,
    visitors: visitorsBetween(b.start, b.end),
  }))
  orders.forEach((o) => {
    const i = bucketIndex(buckets, o.date)
    if (i >= 0) {
      rows[i].orders += 1
      if (isPaid(o)) rows[i].revenue += o.amount
      return
    }
    const j = bucketIndex(prevBuckets, o.date)
    if (j >= 0 && j < rows.length) {
      rows[j].prevOrders += 1
      if (isPaid(o)) rows[j].prevRevenue += o.amount
    }
  })
  customers.forEach((c) => {
    const i = bucketIndex(buckets, c.joined)
    if (i >= 0) rows[i].customers += 1
  })
  return rows.map((r) => ({
    ...r,
    revenue: Math.round(r.revenue),
    prevRevenue: Math.round(r.prevRevenue),
    conversion: r.visitors ? Number(((r.orders / r.visitors) * 100).toFixed(2)) : 0,
  }))
}

// Last N months vs the same months one year earlier.
export function monthlyComparison(orders, now = new Date(), months = 12) {
  const start = startOfMonth(addMonths(now, -(months - 1)))
  const buckets = makeBuckets(start, endOfMonth(now), 'month')
  const prev = makeBuckets(addMonths(start, -12), new Date(start.getTime() - 1), 'month')
  const rows = buckets.map((b) => ({ label: b.label, revenue: 0, lastYear: 0, orders: 0, lastYearOrders: 0 }))
  orders.forEach((o) => {
    const i = bucketIndex(buckets, o.date)
    if (i >= 0) {
      rows[i].orders += 1
      if (isPaid(o)) rows[i].revenue += o.amount
      return
    }
    const j = bucketIndex(prev, o.date)
    if (j >= 0) {
      rows[j].lastYearOrders += 1
      if (isPaid(o)) rows[j].lastYear += o.amount
    }
  })
  return rows.map((r) => ({ ...r, revenue: Math.round(r.revenue), lastYear: Math.round(r.lastYear) }))
}

export function categoryBreakdown(orders, start, end) {
  const map = Object.fromEntries(CATEGORIES.map((c) => [c, { name: c, value: 0, units: 0, orders: 0 }]))
  orders.forEach((o) => {
    if (!isPaid(o) || !inRange(o.date, start, end)) return
    const seen = new Set()
    o.items.forEach((it) => {
      const row = map[it.category] || (map[it.category] = { name: it.category, value: 0, units: 0, orders: 0 })
      row.value += it.price * it.qty
      row.units += it.qty
      if (!seen.has(it.category)) {
        row.orders += 1
        seen.add(it.category)
      }
    })
  })
  return Object.values(map)
    .map((r) => ({ ...r, value: Math.round(r.value) }))
    .sort((a, b) => b.value - a.value)
}

export function customerGrowth(customers, now = new Date(), months = 12) {
  const start = startOfMonth(addMonths(now, -(months - 1)))
  const buckets = makeBuckets(start, endOfMonth(now), 'month')
  const rows = buckets.map((b) => ({ label: b.label, newCustomers: 0, total: 0 }))
  let before = 0
  customers.forEach((c) => {
    const t = new Date(c.joined)
    if (t < start) before += 1
    const i = bucketIndex(buckets, c.joined)
    if (i >= 0) rows[i].newCustomers += 1
  })
  let running = before
  return rows.map((r) => {
    running += r.newCustomers
    return { ...r, total: running }
  })
}

export function channelAcquisition(customers, now = new Date(), months = 6) {
  const start = startOfMonth(addMonths(now, -(months - 1)))
  const buckets = makeBuckets(start, endOfMonth(now), 'month')
  const rows = buckets.map((b) => ({ label: b.label, ...Object.fromEntries(CHANNELS.map((c) => [c, 0])) }))
  customers.forEach((c) => {
    const i = bucketIndex(buckets, c.joined)
    if (i >= 0 && c.channel in rows[i]) rows[i][c.channel] += 1
  })
  return rows
}

export function topProducts(orders, start, end, limit = 5) {
  const map = {}
  orders.forEach((o) => {
    if (!isPaid(o) || !inRange(o.date, start, end)) return
    o.items.forEach((it) => {
      const row = map[it.productId] || (map[it.productId] = { id: it.productId, name: it.name, category: it.category, units: 0, revenue: 0 })
      row.units += it.qty
      row.revenue += it.price * it.qty
    })
  })
  return Object.values(map)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
    .map((r) => ({ ...r, revenue: Math.round(r.revenue) }))
}
