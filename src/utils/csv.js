// columns: [{ key: 'id', label: 'Order ID', value?: (row) => any }]
export function toCSV(rows, columns) {
  const escape = (value) => {
    if (value === null || value === undefined) return ''
    const s = String(value)
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const header = columns.map((c) => escape(c.label)).join(',')
  const body = rows.map((row) =>
    columns.map((c) => escape(c.value ? c.value(row) : row[c.key])).join(','),
  )
  return [header, ...body].join('\r\n')
}

export function downloadCSV(filename, rows, columns) {
  const csv = toCSV(rows, columns)
  // BOM so Excel opens UTF-8 correctly
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const fileStamp = (d = new Date()) => d.toISOString().slice(0, 10)
