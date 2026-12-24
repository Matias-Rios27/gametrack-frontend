import { authFetch } from "@/lib/auth-fetch"
import { appidOf } from "@/lib/game-display"
import type { Saga, SagaDetection } from "@/lib/saga"
import type { SagaFields, UsuarioJuego } from "@/lib/services/games"

export const fetchSaga = (id: string) => authFetch<Saga>(`/api/sagas/${encodeURIComponent(id)}`)

export const detectSagas = (games: UsuarioJuego[]) =>
  authFetch<{ results: Record<string, SagaDetection> }>("/api/sagas/detect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      games: games.map((game) => ({ id: game.id, title: game.juego!.titulo.slice(0, 200), steamAppid: appidOf(game) })),
    }),
  })

export const toSagaFields = ({ igdbId, saga }: SagaDetection): SagaFields => ({
  igdb_id: igdbId,
  saga_id: saga?.id ?? null,
  saga_nombre: saga?.name ?? null,
  saga_orden: saga?.position ?? null,
  saga_total: saga?.total ?? null,
})
