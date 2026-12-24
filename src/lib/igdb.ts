// Consultas a IGDB (la base de juegos de Twitch): solo se usa en el servidor
import type { DetectInput, SagaGame } from "@/lib/saga"
import { titleKey } from "@/lib/text"

const TOKEN_URL = "https://id.twitch.tv/oauth2/token"
const API = "https://api.igdb.com/v4"
// Juego principal, remake y remaster
const MAIN_TYPES = [0, 8, 9]
const STEAM_SOURCE = 1
const GAME_FIELDS = "name, game_type, first_release_date, version_parent, collections.name, franchises.name, franchise.name"

interface Named {
  id: number
  name: string
}

interface IgdbGame {
  id: number
  name: string
  game_type?: number
  first_release_date?: number
  version_parent?: number
  collections?: Named[]
  franchises?: Named[]
  franchise?: Named
  cover?: { image_id?: string }
  external_games?: { uid?: string; external_game_source?: number }[]
}

export interface GameMatch {
  igdbId: number | null
  saga: { id: string; name: string } | null
}

export const igdbReady = () => Boolean(process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET)

let token: { value: string; expiresAt: number } | null = null

async function getToken() {
  if (token && token.expiresAt > Date.now()) return token.value

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.TWITCH_CLIENT_ID!,
      client_secret: process.env.TWITCH_CLIENT_SECRET!,
      grant_type: "client_credentials",
    }),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`Twitch respondió ${res.status}`)
  const data = await res.json()
  token = { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 }
  return token.value
}

// Una petición cada 260 ms respeta el límite de 4 por segundo
let turn: Promise<unknown> = Promise.resolve()
const nextTurn = () => {
  const mine = turn
  turn = mine.then(() => new Promise((resolve) => setTimeout(resolve, 260)))
  return mine
}

async function query<T>(endpoint: string, body: string): Promise<T[]> {
  await nextTurn()
  const res = await fetch(`${API}/${endpoint}`, {
    method: "POST",
    headers: {
      "Client-ID": process.env.TWITCH_CLIENT_ID!,
      Authorization: `Bearer ${await getToken()}`,
      Accept: "application/json",
    },
    body,
    cache: "no-store",
  })
  if (res.status === 401) token = null
  if (!res.ok) throw new Error(`IGDB ${endpoint} respondió ${res.status}`)
  return res.json()
}

// El título va entre comillas dentro de la consulta: se quitan los caracteres que la romperían
const clean = (title: string) => title.replace(/["\\;™®©]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100)

// Las tiendas añaden apellidos de edición que IGDB no usa
const EDITION =
  /[\s:—–-]*\(?\b(remastered|goty( edition)?|game of the year edition|definitive edition|enhanced edition|complete edition|director'?s cut|versión del director)\b\)?\s*$/i

const baseTitle = (title: string) => {
  let current = title
  while (EDITION.test(current)) current = current.replace(EDITION, "")
  return current || title
}

// Con títulos repetidos (original y remake) gana el más reciente
async function findByTitle(title: string) {
  for (const term of new Set([clean(title), baseTitle(clean(title))])) {
    if (!term) continue
    const results = await query<IgdbGame>("games", `search "${term}"; fields ${GAME_FIELDS}; limit 20;`)
    const [match] = results
      .filter((game) => titleKey(game.name) === titleKey(term) && MAIN_TYPES.includes(game.game_type ?? 0))
      .sort((a, b) => (b.first_release_date ?? 0) - (a.first_release_date ?? 0))
    if (match) return match
  }
  return null
}

const getByIds = (ids: number[]) =>
  ids.length
    ? query<IgdbGame>("games", `fields ${GAME_FIELDS}; where id = (${ids.join(",")}); limit 500;`)
    : Promise.resolve([])

// La serie manda sobre la franquicia; si hay varias, la que aparece en el título
function pickSaga(game: IgdbGame) {
  const options = game.collections?.length
    ? game.collections.map((item) => ({ id: `c${item.id}`, name: item.name }))
    : [game.franchise, ...(game.franchises ?? [])]
        .filter((item): item is Named => Boolean(item))
        .map((item) => ({ id: `f${item.id}`, name: item.name }))

  return options.find((option) => titleKey(game.name).includes(titleKey(option.name))) ?? options[0] ?? null
}

// Reconoce cada juego por su appid de Steam y, si no, por el título
export async function matchGames(inputs: DetectInput[]) {
  const appids = [...new Set(inputs.flatMap((input) => (input.steamAppid ? [input.steamAppid] : [])))]
  const links = appids.length
    ? await query<{ game: number; uid: string }>(
        "external_games",
        `fields game, uid; where external_game_source = ${STEAM_SOURCE} & uid = (${appids.map((id) => `"${id}"`).join(",")}); limit 500;`
      )
    : []
  const byAppid = new Map(links.map((link) => [Number(link.uid), link.game]))

  const known = await getByIds([...new Set(byAppid.values())])
  const byId = new Map(known.map((game) => [game.id, game]))

  const found = new Map<string, IgdbGame | null>()
  for (const input of inputs) {
    const id = input.steamAppid ? byAppid.get(input.steamAppid) : undefined
    found.set(input.id, (id ? byId.get(id) : undefined) ?? (await findByTitle(input.title)))
  }

  // Una edición especial cuenta como su juego original
  const parentIds = [...found.values()].flatMap((game) => (game?.version_parent ? [game.version_parent] : []))
  const parents = new Map((await getByIds([...new Set(parentIds)])).map((game) => [game.id, game]))

  return new Map<string, GameMatch>(
    inputs.map((input) => {
      const match = found.get(input.id)
      const game = match?.version_parent ? (parents.get(match.version_parent) ?? match) : match
      return [input.id, { igdbId: game?.id ?? null, saga: game ? pickSaga(game) : null }]
    })
  )
}

const coverUrl = (imageId: string) => `https://images.igdb.com/igdb/image/upload/t_cover_big/${imageId}.jpg`

// Todos los juegos de una saga, del primero al último según su lanzamiento original
export async function fetchSaga(sagaId: string) {
  const field = sagaId.startsWith("c") ? "collections" : "franchises"
  const id = Number(sagaId.slice(1))

  const [info] = await query<Named>(field, `fields name; where id = ${id};`)
  if (!info) return null

  const results = await query<IgdbGame>(
    "games",
    `fields name, first_release_date, cover.image_id, external_games.uid, external_games.external_game_source; where ${field} = (${id}) & game_type = (${MAIN_TYPES.join(",")}) & version_parent = null; limit 200;`
  )

  const games: SagaGame[] = results
    // Los anunciados sin fecha van al final
    .sort((a, b) => (a.first_release_date ?? Infinity) - (b.first_release_date ?? Infinity))
    .map((game) => {
      const steam = game.external_games?.find((item) => item.external_game_source === STEAM_SOURCE)
      return {
        igdbId: game.id,
        name: game.name,
        releaseDate: game.first_release_date ? new Date(game.first_release_date * 1000).toISOString().slice(0, 10) : null,
        cover: game.cover?.image_id ? coverUrl(game.cover.image_id) : null,
        steamAppid: Number(steam?.uid) || null,
      }
    })

  return { id: sagaId, name: info.name, games }
}
