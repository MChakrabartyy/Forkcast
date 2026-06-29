import { useEffect, useState } from 'react'
import type { Cuisine } from './theme'

const STORAGE_KEY = 'forkcast-cuisine-preferences'

type Prefs = Partial<Record<Cuisine, number>>

function load(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function save(prefs: Prefs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
}

export function usePreferences() {
  const [prefs, setPrefs] = useState<Prefs>(load)

  useEffect(() => {
    save(prefs)
  }, [prefs])

  function record(cuisine: Cuisine, liked: boolean) {
    setPrefs((prev) => {
      const current = prev[cuisine] ?? 0
      const next = Math.max(-3, Math.min(5, current + (liked ? 1 : -1)))
      return { ...prev, [cuisine]: next }
    })
  }

  function scoreFor(cuisine: Cuisine) {
    return prefs[cuisine] ?? 0
  }

  return { prefs, record, scoreFor }
}
