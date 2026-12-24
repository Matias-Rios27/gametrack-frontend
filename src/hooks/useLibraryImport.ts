"use client"

import { useState } from "react"
import { useAuth } from "@/context/AuthContext"
import type { LibraryGame } from "@/lib/library"
import { importGame } from "@/lib/services/games"
import { toHours } from "@/lib/steam"

// Lleva un juego de una biblioteca a la línea
export function useLibraryImport(onImported: () => void) {
  const { user } = useAuth()
  const [busyKey, setBusyKey] = useState("")
  const [error, setError] = useState("")

  const add = async (item: LibraryGame) => {
    if (!user) return
    setError("")
    setBusyKey(`${item.source}-${item.id}`)
    try {
      await importGame(user.uid, {
        titulo: item.name,
        portada_url: item.cover,
        plataforma: item.platform,
        steam_appid: item.source === "steam" ? Number(item.id) : null,
        psn_id: item.source === "psn" ? item.id : null,
        horas: toHours(item.minutes),
      })
      onImported()
    } catch (err) {
      console.error("Error al añadir el juego a la línea", err)
      setError(`No se pudo añadir ${item.name}.`)
    } finally {
      setBusyKey("")
    }
  }

  return { add, busyKey, error }
}
