import { useMemo, useState } from 'react'

// Sorting for table rows. getValue lets columns sort by derived values.
export function useSort(rows, initialKey, initialDir = 'desc', getValue) {
  const [sort, setSort] = useState({ key: initialKey, dir: initialDir })

  const sorted = useMemo(() => {
    if (!sort.key) return rows
    const read = getValue || ((row, key) => row[key])
    const factor = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const va = read(a, sort.key)
      const vb = read(b, sort.key)
      if (va === vb) return 0
      if (va === undefined || va === null) return 1
      if (vb === undefined || vb === null) return -1
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * factor
      return String(va).localeCompare(String(vb), undefined, { numeric: true }) * factor
    })
  }, [rows, sort, getValue])

  const toggleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))

  return { sorted, sortKey: sort.key, sortDir: sort.dir, toggleSort }
}

export function usePagination(rows, pageSize = 10) {
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, totalPages)
  const pageRows = useMemo(
    () => rows.slice((current - 1) * pageSize, current * pageSize),
    [rows, current, pageSize],
  )
  return { page: current, setPage, totalPages, pageRows, pageSize, total: rows.length }
}
