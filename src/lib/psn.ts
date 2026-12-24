// Lectura de PlayStation con la cuenta secundaria de la app: solo se usa en el servidor
import {
  exchangeAccessCodeForAuthTokens,
  exchangeNpssoForAccessCode,
  exchangeRefreshTokenForAuthTokens,
  getProfileFromUserName,
  getUserPlayedGames,
} from "psn-api"
import { parseDuration, type PsnTitle } from "@/lib/library"
import { titleKey } from "@/lib/text"

export class PsnError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
  }
}

export const psnReady = () => Boolean(process.env.PSN_NPSSO)

// Online ID de PSN: de 3 a 16 caracteres y empieza con letra
export const PSN_ID = /^[A-Za-z][A-Za-z0-9_-]{2,15}$/

const MAX_TITLES = 600
const CACHE_MS = 60 * 60 * 1000

let tokens: { access: string; expiresAt: number; refresh: string; refreshExpiresAt: number } | null = null

async function authorization() {
  if (tokens && tokens.expiresAt > Date.now()) return { accessToken: tokens.access }

  try {
    const next =
      tokens && tokens.refreshExpiresAt > Date.now()
        ? await exchangeRefreshTokenForAuthTokens(tokens.refresh)
        : await exchangeAccessCodeForAuthTokens(await exchangeNpssoForAccessCode(process.env.PSN_NPSSO!))
    // La librería no avisa si el canje falla: se comprueba aquí
    if (!next.accessToken) throw new Error("PSN no entregó un token")

    tokens = {
      access: next.accessToken,
      expiresAt: Date.now() + (next.expiresIn - 60) * 1000,
      refresh: next.refreshToken,
      refreshExpiresAt: Date.now() + (next.refreshTokenExpiresIn - 60) * 1000,
    }
    return { accessToken: tokens.access }
  } catch (error) {
    tokens = null
    console.error("No se pudo autenticar con PSN; revisa PSN_NPSSO:", error)
    throw new PsnError("PlayStation no está disponible en este momento", 503)
  }
}

export async function findPsnAccount(onlineId: string) {
  const auth = await authorization()
  try {
    const { profile } = await getProfileFromUserName(auth, onlineId)
    return {
      accountId: profile.accountId,
      onlineId: profile.onlineId,
      avatar: profile.avatarUrls?.[0]?.avatarUrl ?? null,
    }
  } catch (error) {
    if (error instanceof Error && /not found/i.test(error.message)) {
      throw new PsnError("No existe una cuenta con ese PSN ID", 404)
    }
    console.error("Error al buscar el perfil de PSN:", error)
    throw new PsnError("PlayStation no respondió. Inténtalo más tarde.", 502)
  }
}

// La versión de PS4 y la de PS5 cuentan como un solo juego
function mergeVersions(titles: PsnTitle[]) {
  const byName = new Map<string, PsnTitle>()
  for (const title of titles) {
    const key = titleKey(title.name)
    const known = byName.get(key)
    if (!known) {
      byName.set(key, title)
      continue
    }
    const preferred = title.platform === "PS5" ? title : known
    const lastPlayed = [known.lastPlayed, title.lastPlayed].sort((a, b) => (b ?? "").localeCompare(a ?? ""))[0]
    byName.set(key, { ...preferred, minutes: known.minutes + title.minutes, lastPlayed })
  }
  return [...byName.values()]
}

const cache = new Map<string, { at: number; games: PsnTitle[] }>()

export async function fetchPsnGames(accountId: string) {
  const cached = cache.get(accountId)
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.games

  const auth = await authorization()
  const titles: PsnTitle[] = []
  try {
    let offset = 0
    do {
      const page = await getUserPlayedGames(auth, accountId, { limit: 200, offset, categories: "ps4_game,ps5_native_game" })
      if (!page.titles.length) break
      titles.push(
        ...page.titles.map((title) => ({
          id: title.titleId,
          name: title.name,
          cover: title.imageUrl || null,
          platform: title.category === "ps5_native_game" ? "PS5" : "PS4",
          minutes: parseDuration(title.playDuration),
          lastPlayed: title.lastPlayedDateTime || null,
        }))
      )
      offset = page.nextOffset
    } while (offset && titles.length < MAX_TITLES)
  } catch (error) {
    console.error("Error al leer los juegos de PSN:", error)
    throw new PsnError("Tu lista de juegos de PlayStation no es visible. Hazla pública e inténtalo de nuevo.", 403)
  }

  const games = mergeVersions(titles)
  cache.set(accountId, { at: Date.now(), games })
  return games
}
