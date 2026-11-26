import { useEffect, useState } from 'react'

export const STORAGE_PREFIX = 'nexora.v1.'

export function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key)
    if (raw !== null) return JSON.parse(raw)
  } catch {
    /* storage unavailable or corrupted — fall back to defaults */
  }
  return typeof fallback === 'function' ? fallback() : fallback
}

export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => readStorage(key, initialValue))

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value))
    } catch {
      /* quota exceeded or private mode — keep working in memory */
    }
  }, [key, value])

  return [value, setValue]
}

export function clearAppStorage() {
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(STORAGE_PREFIX))
      .forEach((k) => window.localStorage.removeItem(k))
  } catch {
    /* ignore */
  }
}
