// Línea de juego: lo que se está jugando y lo que sigue, en el orden del usuario
import type { UsuarioJuego } from "@/lib/services/games"
import { titleKey } from "@/lib/text"

export interface Timeline {
  playing: UsuarioJuego[]
  queued: UsuarioJuego[]
}

export const lastActivity = (game: UsuarioJuego) =>
  new Date(game.updatedAt || game.fecha_inicio || game.createdAt || 0).getTime()

// Sin posición guardada van al final
const position = (game: UsuarioJuego) => game.orden_linea ?? Number.MAX_SAFE_INTEGER

export function buildTimeline(games: UsuarioJuego[]): Timeline {
  const group = (estado: UsuarioJuego["estado"], tie: (a: UsuarioJuego, b: UsuarioJuego) => number) =>
    games.filter((game) => game.estado === estado).sort((a, b) => position(a) - position(b) || tie(a, b))

  return {
    playing: group("jugando", (a, b) => lastActivity(b) - lastActivity(a)),
    // En la cola, lo que lleva más tiempo esperando va primero
    queued: group("pendiente", (a, b) => lastActivity(a) - lastActivity(b)),
  }
}

export const timelineIds = ({ playing, queued }: Timeline) => [...playing, ...queued].map((game) => game.id!)

// Aplica el orden nuevo sobre la colección
export const applyOrder = (games: UsuarioJuego[], ids: string[]) =>
  games.map((game) => {
    const index = ids.indexOf(game.id!)
    return index === -1 ? game : { ...game, orden_linea: index }
  })

// Sube o baja un juego dentro de su grupo
export function moveId(ids: string[], id: string, step: -1 | 1) {
  const from = ids.indexOf(id)
  const to = from + step
  if (from === -1 || to < 0 || to >= ids.length) return ids
  const next = [...ids]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

export const sameSaga = (a: UsuarioJuego, b: UsuarioJuego) =>
  Boolean(a.saga_nombre && b.saga_nombre) && titleKey(a.saga_nombre!) === titleKey(b.saga_nombre!)

export function sagaLabel(game: UsuarioJuego) {
  if (!game.saga_nombre) return null
  if (!game.saga_orden) return game.saga_nombre
  return game.saga_total
    ? `${game.saga_nombre} · ${game.saga_orden} de ${game.saga_total}`
    : `${game.saga_nombre} · #${game.saga_orden}`
}
