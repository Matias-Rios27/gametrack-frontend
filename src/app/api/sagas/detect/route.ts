import { NextResponse } from "next/server"
import { fail, readSession } from "@/lib/api-auth"
import { igdbReady } from "@/lib/igdb"
import { DETECT_LIMIT, type DetectInput } from "@/lib/saga"
import { detectSagas } from "@/lib/sagas-server"

// Solo pasan juegos con la forma esperada
function readGames(body: unknown): DetectInput[] | null {
  const games = (body as { games?: unknown })?.games
  if (!Array.isArray(games) || games.length === 0 || games.length > DETECT_LIMIT) return null

  const valid = games.every(
    (game) =>
      typeof game?.id === "string" &&
      typeof game.title === "string" &&
      game.title.length > 0 &&
      game.title.length <= 200 &&
      (game.steamAppid === null || (Number.isInteger(game.steamAppid) && game.steamAppid > 0))
  )
  return valid ? (games as DetectInput[]) : null
}

export async function POST(request: Request) {
  if (!(await readSession(request))) return fail("Debes iniciar sesión", 401)

  const games = readGames(await request.json().catch(() => null))
  if (!games) return fail("Lista de juegos inválida", 400)
  if (!igdbReady()) return fail("Las sagas automáticas no están configuradas", 503)

  try {
    return NextResponse.json({ results: await detectSagas(games) })
  } catch (error) {
    console.error("Error al detectar sagas:", error)
    return fail("No se pudieron buscar las sagas", 502)
  }
}
