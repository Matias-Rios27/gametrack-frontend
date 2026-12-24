"use client"

import { useCallback, useEffect, useState } from "react"
import { useAuth } from "@/context/AuthContext"
import { getUserGames, type UsuarioJuego } from "@/lib/services/games"
import { getUserWishlist, type WishlistItem } from "@/lib/services/wishlist"
import { fetchSteamLibrary,  toHours, type SteamOwnedGame } from "@/lib/steam"
import { buildTimeline, type Timeline } from "@/lib/timeline"

export interface DashboardData {
  loading: boolean
  games: UsuarioJuego[]
  line: Timeline
  completedCount: number
  steamHours: number
  steamLibrary: SteamOwnedGame[]
  priorityWishlist: WishlistItem[]
  spentUsd: number
}

const initialState: DashboardData = {
  loading: true,
  games: [],
  line: { playing: [], queued: [] },
  completedCount: 0,
  steamHours: 0,
  steamLibrary: [],
  priorityWishlist: [],
  spentUsd: 0,
}

// Precio promedio estimado por juego cuando no hay gasto real guardado
const AVERAGE_GAME_PRICE_USD = 15

// "reload" vuelve a pedir todo sin mostrar de nuevo el esqueleto
export function useDashboardData(): DashboardData & { reload: () => void } {
  const { user, userData } = useAuth()
  const steamId: string | undefined = userData?.steamId ?? undefined
  const spentSteam: number | undefined = userData?.spent_steam
  const [data, setData] = useState<DashboardData>(initialState)
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => setVersion((current) => current + 1), [])

  useEffect(() => {
    if (!user) return
    let cancelled = false

    const load = async () => {
      try {
        // Las tres fuentes se piden en paralelo
        const [games, wishlist, steamLibrary] = await Promise.all([
          getUserGames(user.uid),
          getUserWishlist(user.uid),
          steamId ? fetchSteamLibrary(steamId) : Promise.resolve([]),
        ])
        if (cancelled) return

        setData({
          loading: false,
          games,
          line: buildTimeline(games),
          completedCount: games.filter((g) => g.estado === "completado").length,
          steamHours: toHours(steamLibrary.reduce((acc, g) => acc + (g.playtime_forever || 0), 0)),
          steamLibrary: [...steamLibrary].sort((a, b) => b.playtime_forever - a.playtime_forever),
          priorityWishlist: wishlist.filter((w) => w.prioridad === "alta"),
          spentUsd: spentSteam || steamLibrary.length * AVERAGE_GAME_PRICE_USD,
        })
      } catch (error) {
        console.error("Error al cargar el dashboard", error)
        if (!cancelled) setData((prev) => ({ ...prev, loading: false }))
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [user, steamId, spentSteam, version])

  return { ...data, reload }
}
