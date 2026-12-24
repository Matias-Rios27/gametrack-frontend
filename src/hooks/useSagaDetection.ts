"use client"

import { useEffect, useRef, useState } from "react"
import { ApiError } from "@/lib/auth-fetch"
import { DETECT_LIMIT } from "@/lib/saga"
import { saveSagaFields, type SagaFields, type UsuarioJuego } from "@/lib/services/games"
import { detectSagas, toSagaFields } from "@/lib/services/sagas"

// Sin claves de IGDB no se vuelve a preguntar hasta recargar la app
let unavailable = false

// Busca una vez la saga de los juegos sin revisar y la guarda; "onDetected" debe ser estable
export function useSagaDetection(games: UsuarioJuego[] | null, onDetected: (updates: Map<string, SagaFields>) => void) {
  const [detecting, setDetecting] = useState(false)
  const attempted = useRef(new Set<string>())

  useEffect(() => {
    if (unavailable) return
    const pending = (games ?? [])
      .filter((game) => game.id && game.juego?.titulo && game.saga_id === undefined && !attempted.current.has(game.id))
      .slice(0, DETECT_LIMIT)
    if (pending.length === 0) return
    pending.forEach((game) => attempted.current.add(game.id!))

    const run = async () => {
      setDetecting(true)
      try {
        const { results } = await detectSagas(pending)
        const updates = new Map<string, SagaFields>()
        await Promise.all(
          Object.entries(results).map(async ([id, detection]) => {
            const fields = toSagaFields(detection)
            await saveSagaFields(id, fields)
            updates.set(id, fields)
          })
        )
        onDetected(updates)
      } catch (error) {
        if (error instanceof ApiError && error.status === 503) unavailable = true
        else console.error("Error al detectar sagas", error)
      } finally {
        setDetecting(false)
      }
    }

    Promise.resolve().then(run)
  }, [games, onDetected])

  return detecting
}
