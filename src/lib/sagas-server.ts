// Sagas con caché en Firestore: solo se usa en el servidor
import { adminDb } from "@/lib/firebase-admin"
import { fetchSaga, igdbReady, matchGames } from "@/lib/igdb"
import type { DetectInput, Saga, SagaDetection } from "@/lib/saga"

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

export async function getSaga(id: string): Promise<Saga | null> {
  const ref = adminDb?.collection("sagas").doc(id)
  const cached = ref ? (await ref.get()).data() : undefined
  const saved = cached ? { id, name: cached.name, games: cached.games } : null
  if (saved && Date.now() - cached!.updatedAt < MAX_AGE_MS) return saved
  if (!igdbReady()) return saved

  try {
    const saga = await fetchSaga(id)
    if (saga && ref) await ref.set({ name: saga.name, games: saga.games, updatedAt: Date.now() })
    return saga
  } catch (error) {
    // Si IGDB falla sirve la copia antigua
    if (saved) return saved
    throw error
  }
}

// Saga de cada juego y su puesto dentro de ella
export async function detectSagas(inputs: DetectInput[]) {
  const matches = await matchGames(inputs)
  const sagas = new Map<string, Saga | null>()
  const results: Record<string, SagaDetection> = {}

  for (const [inputId, { igdbId, saga: found }] of matches) {
    if (found && !sagas.has(found.id)) sagas.set(found.id, await getSaga(found.id))
    const saga = found ? sagas.get(found.id) : null
    const position = saga ? saga.games.findIndex((game) => game.igdbId === igdbId) + 1 : 0

    results[inputId] = {
      igdbId,
      // Una saga de un solo juego no aporta nada
      saga: saga && saga.games.length > 1 ? { id: saga.id, name: saga.name, position: position || null, total: saga.games.length } : null,
    }
  }

  return results
}
