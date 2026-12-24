// Datos para mostrar un juego de la colección o de la wishlist
import type { Juego } from "@/lib/services/games"
import { steamCoverUrl } from "@/lib/steam"

type Displayable = { steam_appid?: number | null; juego?: Juego }

export const titleOf = (game: Displayable) => game.juego?.titulo || "Juego sin título"

export const appidOf = (game: Displayable) => game.steam_appid ?? game.juego?.steam_appid ?? null

export const coverOf = (game: Displayable) => {
  const appid = appidOf(game)
  return game.juego?.portada_url || (appid ? steamCoverUrl(appid) : null)
}
