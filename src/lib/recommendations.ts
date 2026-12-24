// Qué seguir jugando: la saga en curso y lo que quedó a medias en las bibliotecas
import { coverOf, titleOf } from "@/lib/game-display"
import { ownedLookup, type LibraryGame } from "@/lib/library"
import type { UsuarioJuego } from "@/lib/services/games"
import { toHours } from "@/lib/steam"
import { titleKey } from "@/lib/text"
import { sameSaga } from "@/lib/timeline"

export interface Recommendation {
  key: string
  title: string
  cover: string | null
  reason: string
  // Uno de los dos: ya está en la colección o viene de una biblioteca
  userGameId?: string
  item?: LibraryGame
}

const RECENT_MS = 14 * 24 * 60 * 60 * 1000
// Con menos tiempo jugado no se considera empezado
const STARTED_MINUTES = 60

const playedAt = (item: LibraryGame) => (item.lastPlayed ? Date.parse(item.lastPlayed) : 0)

export function recommendGames(games: UsuarioJuego[], library: LibraryGame[], now = Date.now(), limit = 4) {
  const picks: Recommendation[] = []
  const seen = new Set<string>()

  const add = (pick: Recommendation) => {
    const key = titleKey(pick.title)
    if (picks.length >= limit || seen.has(key)) return
    seen.add(key)
    picks.push(pick)
  }

  // La siguiente entrega de una saga en curso
  for (const current of games.filter((game) => game.estado === "jugando" && game.saga_orden)) {
    const [next] = games
      .filter(
        (game) =>
          sameSaga(game, current) &&
          (game.saga_orden ?? 0) > current.saga_orden! &&
          (game.estado === "pendiente" || game.estado === "pausado")
      )
      .sort((a, b) => a.saga_orden! - b.saga_orden!)
    if (next) {
      add({ key: next.id!, title: titleOf(next), cover: coverOf(next), reason: `Sigue en ${next.saga_nombre}`, userGameId: next.id })
    }
  }

  const owned = ownedLookup(games)
  const unlisted = library.filter((item) => !owned(item))
  const fromLibrary = (item: LibraryGame, reason: string) =>
    add({ key: `${item.source}-${item.id}`, title: item.name, cover: item.cover, reason, item })

  unlisted
    .filter((item) => item.recentMinutes > 0 || (playedAt(item) > 0 && now - playedAt(item) < RECENT_MS))
    .sort((a, b) => b.recentMinutes - a.recentMinutes || playedAt(b) - playedAt(a))
    .forEach((item) => fromLibrary(item, "Lo jugaste hace poco"))

  unlisted
    .filter((item) => item.minutes >= STARTED_MINUTES)
    .sort((a, b) => b.minutes - a.minutes)
    .forEach((item) => fromLibrary(item, `Lo empezaste: ${toHours(item.minutes)} h`))

  return picks
}
