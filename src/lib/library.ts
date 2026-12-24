// Juegos de las bibliotecas externas y su relación con la colección del usuario
import { appidOf } from "@/lib/game-display"
import type { UsuarioJuego } from "@/lib/services/games"
import { steamCoverUrl, type SteamOwnedGame } from "@/lib/steam"
import { titleKey } from "@/lib/text"

export type LibrarySource = "steam" | "psn"

export interface LibraryGame {
  source: LibrarySource
  id: string
  name: string
  cover: string | null
  platform: string
  minutes: number
  recentMinutes: number
  lastPlayed: string | null
}

// Forma que entrega /api/psn/games
export interface PsnTitle {
  id: string
  name: string
  cover: string | null
  platform: string
  minutes: number
  lastPlayed: string | null
}

export const fromSteam = (game: SteamOwnedGame): LibraryGame => ({
  source: "steam",
  id: String(game.appid),
  name: game.name,
  cover: steamCoverUrl(game.appid),
  platform: "PC (Steam)",
  minutes: game.playtime_forever || 0,
  recentMinutes: game.playtime_2weeks || 0,
  lastPlayed: null,
})

export const fromPsn = (title: PsnTitle): LibraryGame => ({ ...title, source: "psn", recentMinutes: 0 })

// Duración ISO ("PT228H56M33S") a minutos
export function parseDuration(value?: string) {
  const match = value?.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?$/)
  return match ? Number(match[1] || 0) * 60 + Number(match[2] || 0) : 0
}

export interface GameRef {
  name: string
  steamAppid?: number | null
  psnId?: string | null
  igdbId?: number | null
}

// Horas apuntadas en la app que ninguna biblioteca cuenta ya: evita sumarlas dos veces
export function hoursOutsideLibraries(games: UsuarioJuego[], library: LibraryGame[]) {
  const ids = new Set(library.map((item) => `${item.source}:${item.id}`))
  const psnTitles = new Set(library.filter((item) => item.source === "psn").map((item) => titleKey(item.name)))

  return games
    .filter((game) => {
      if (game.steam_appid && ids.has(`steam:${game.steam_appid}`)) return false
      if (game.psn_id && ids.has(`psn:${game.psn_id}`)) return false
      // Por título solo en consola: la copia de otro sistema cuenta aparte
      const onConsole = /ps[45]|playstation/i.test(game.juego?.plataforma || "")
      return !(onConsole && psnTitles.has(titleKey(game.juego?.titulo || "")))
    })
    .reduce((total, game) => total + (game.horas_jugadas || 0), 0)
}

// Índice para revisar bibliotecas grandes sin recorrer la colección en cada juego
export function ownedLookup(games: UsuarioJuego[]) {
  const index = new Map<string, UsuarioJuego>()
  for (const game of games) {
    const appid = appidOf(game)
    if (appid) index.set(`steam:${appid}`, game)
    if (game.psn_id) index.set(`psn:${game.psn_id}`, game)
    if (game.juego?.titulo) index.set(`title:${titleKey(game.juego.titulo)}`, game)
  }
  return (item: LibraryGame) => index.get(`${item.source}:${item.id}`) ?? index.get(`title:${titleKey(item.name)}`)
}

// Busca el juego en la colección por identificador y, si no, por título
export function findOwned(games: UsuarioJuego[], ref: GameRef) {
  const byId = games.find(
    (game) =>
      (ref.steamAppid && appidOf(game) === ref.steamAppid) ||
      (ref.psnId && game.psn_id === ref.psnId) ||
      (ref.igdbId && game.igdb_id === ref.igdbId)
  )
  if (byId) return byId

  const key = titleKey(ref.name)
  return games.find(
    (game) =>
      titleKey(game.juego?.titulo || "") === key &&
      // Mismo nombre con otro id de IGDB es otra entrega (original y remake)
      !(ref.igdbId && game.igdb_id && game.igdb_id !== ref.igdbId)
  )
}
