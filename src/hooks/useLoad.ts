"use client"

import { useEffect, useState } from "react"

// Carga datos asíncronos; "load" debe ser estable (useCallback o useMemo) y null cuando no hay nada que pedir
export function useLoad<T>(load: (() => Promise<T>) | null) {
  const [result, setResult] = useState<{ source: unknown; data: T | null; failed: boolean }>({
    source: null,
    data: null,
    failed: false,
  })

  useEffect(() => {
    if (!load) return
    let cancelled = false

    load()
      .then((data) => {
        if (!cancelled) setResult({ source: load, data, failed: false })
      })
      .catch((error) => {
        console.error("Error al cargar los datos", error)
        if (!cancelled) setResult({ source: load, data: null, failed: true })
      })

    return () => {
      cancelled = true
    }
  }, [load])

  const setData = (update: (data: T) => T) =>
    setResult((current) => (current.data === null ? current : { ...current, data: update(current.data) }))

  return { data: result.data, failed: result.failed, loading: load !== null && result.source !== load, setData }
}
