"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { updateUserGameStats, type UsuarioJuego } from "@/lib/services/games"
import { toHours, type SteamOwnedGame } from "@/lib/steam"

// Sincroniza horas y logros de un juego de Steam; lo hace una vez al abrirlo
export function useSteamSync(
  game: UsuarioJuego | null,
  steamId: string | undefined,
  onSynced: (stats: { horas_jugadas: number; progreso?: number }) => void
) {
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState("")
  const synced = useRef(false)
  const canSync = Boolean(game?.steam_appid && steamId)

  const sync = useCallback(async () => {
    if (!game?.id || !game.steam_appid || !steamId) return
    setSyncing(true)
    setError("")
    try {
      const library = await (await fetch(`/api/steam/games?steamid=${steamId}`)).json()
      const owned: SteamOwnedGame | undefined = library.response?.games?.find(
        (item: SteamOwnedGame) => item.appid === game.steam_appid
      )
      const hours = owned ? toHours(owned.playtime_forever) : game.horas_jugadas || 0

      const achievements = await (
        await fetch(`/api/steam/achievements?steamid=${steamId}&appid=${game.steam_appid}`)
      ).json()

      if (achievements.error === "PRIVACY_ERROR" || achievements.error?.includes("private")) {
        setError("Tu perfil de Steam es privado. Pon 'Detalles de los juegos' como Público.")
      } else if (achievements.error) {
        setError("Steam no tiene logros para este juego.")
      }

      // El progreso solo se actualiza si Steam entrego logros
      const progress: number | undefined = !achievements.error && achievements.total > 0 ? achievements.percentage : undefined

      // Sin cambios no se escribe: abrir el juego no debe alterar su última actividad
      const changed = hours !== (game.horas_jugadas || 0) || (progress !== undefined && progress !== (game.progreso || 0))
      if (!changed) return

      const stats = progress === undefined ? { horas_jugadas: hours } : { horas_jugadas: hours, progreso: progress }
      await updateUserGameStats(game.id, stats)
      onSynced(stats)
    } catch (err) {
      console.error("Error al sincronizar con Steam", err)
      setError("No se pudo sincronizar con Steam. Revisa tu conexión.")
    } finally {
      setSyncing(false)
    }
  }, [game, steamId, onSynced])

  useEffect(() => {
    if (!canSync || synced.current) return
    synced.current = true
    Promise.resolve().then(sync)
  }, [canSync, sync])

  return { canSync, syncing, error, sync }
}
