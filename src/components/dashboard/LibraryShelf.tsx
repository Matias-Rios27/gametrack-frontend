"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/Button"
import { CoverRail } from "@/components/ui/CoverRail"
import { FormError } from "@/components/ui/FormError"
import { GameCover } from "@/components/ui/GameCover"
import { LoadError } from "@/components/ui/LoadError"
import { SectionHeader } from "@/components/ui/SectionHeader"
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton"
import { ownedLookup, type LibraryGame, type LibrarySource } from "@/lib/library"
import type { UsuarioJuego } from "@/lib/services/games"
import { toHours } from "@/lib/steam"
import { cn } from "@/lib/utils"

const BATCH = 40
// Espera mínima entre aperturas al pasar el mouse: evita que un libro arrastre al siguiente
const HOVER_LOCK_MS = 350

const SOURCE_NAMES: Record<LibrarySource, string> = { steam: "Steam", psn: "PlayStation" }

interface ShelfActions {
  onAdd: (item: LibraryGame) => void
  busyKey: string
}

// Fila de lomos: el libro que se apunta, enfoca o toca se abre y muestra su portada
function Shelf({ games, collection, onAdd, busyKey }: ShelfActions & { games: LibraryGame[]; collection: UsuarioJuego[] }) {
  const [openId, setOpenId] = useState(games[0]?.id ?? "")
  const [count, setCount] = useState(BATCH)
  const openedAt = useRef(0)
  const owned = ownedLookup(collection)
  const visible = games.slice(0, count)

  const loadMore = () => setCount((current) => (current < games.length ? current + BATCH : current))

  const hover = (id: string, at: number) => {
    if (id === openId || at - openedAt.current < HOVER_LOCK_MS) return
    openedAt.current = at
    setOpenId(id)
  }

  // Con las flechas se recorre el estante; Tab solo entra al libro abierto
  const handleKeys = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const books = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-book]")]
    const current = books.indexOf(e.target as HTMLButtonElement)
    if (current === -1) return
    const next = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: books.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    books[next]?.focus()
    if (next > books.length - 5) loadMore()
  }

  return (
    <div onKeyDown={handleKeys} className="border-b-4 border-border">
      <CoverRail label="Juegos del estante" listClassName="snap-none gap-1 pb-1" onNearEnd={loadMore}>
        {visible.map((game) => {
          const open = game.id === openId
          const mine = owned(game)
          const hours = toHours(game.minutes)

          return (
            <li
              key={game.id}
              className={cn(
                "relative h-64 shrink-0 overflow-hidden rounded-sm border border-border transition-[width] duration-300 md:h-72",
                "has-[>button:focus-visible]:ring-2 has-[>button:focus-visible]:ring-primary",
                open ? "w-44 md:w-48" : "w-11"
              )}
            >
              <GameCover src={game.cover} title={game.name} decorative className="absolute inset-0 rounded-none" />
              <button
                type="button"
                data-book
                aria-expanded={open}
                aria-label={`${game.name}, ${hours} horas jugadas`}
                tabIndex={open ? 0 : -1}
                onClick={() => setOpenId(game.id)}
                onFocus={() => setOpenId(game.id)}
                onPointerMove={(e) => e.pointerType === "mouse" && hover(game.id, e.timeStamp)}
                className="absolute inset-0 w-full"
              >
                {!open && (
                  <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-black/70">
                    <span className="max-h-[92%] rotate-180 truncate text-xs font-semibold uppercase tracking-wider text-white [writing-mode:vertical-rl]">
                      {game.name}
                    </span>
                  </span>
                )}
              </button>

              {open && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent p-3 pt-10 text-white">
                  <p className="line-clamp-2 text-sm font-semibold">{game.name}</p>
                  <p className="text-xs text-white/80">{hours} h jugadas</p>
                  <div className="pointer-events-auto mt-2">
                    {mine ? (
                      <Link href={`/games/${mine.id}`} className={buttonVariants({ size: "sm", className: "w-full" })}>
                        Ver ficha
                      </Link>
                    ) : (
                      <Button size="sm" className="w-full" disabled={busyKey === `${game.source}-${game.id}`} onClick={() => onAdd(game)}>
                        A mi línea
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </CoverRail>
    </div>
  )
}

interface LibraryShelfProps extends ShelfActions {
  steam: LibraryGame[]
  psn: { linked: boolean; games: LibraryGame[]; loading: boolean; failed: boolean }
  collection: UsuarioJuego[]
  error: string
}

export function LibraryShelf({ steam, psn, collection, error, onAdd, busyKey }: LibraryShelfProps) {
  const [chosen, setChosen] = useState<LibrarySource | null>(null)

  const sources = [steam.length > 0 && "steam", psn.linked && "psn"].filter(Boolean) as LibrarySource[]
  if (sources.length === 0) return null

  const source = chosen && sources.includes(chosen) ? chosen : sources[0]
  // Los de más horas primero
  const games = [...(source === "steam" ? steam : psn.games)].sort((a, b) => b.minutes - a.minutes)

  return (
    <section aria-labelledby="shelf-title">
      <SectionHeader id="shelf-title" title="Mi estante" action={{ label: "Importar juegos", href: "/games/add" }} />

      {sources.length > 1 && (
        <div role="group" aria-label="Biblioteca" className="mb-4 inline-flex rounded-md border border-border p-0.5">
          {sources.map((option) => (
            <Button
              key={option}
              size="sm"
              variant={source === option ? "primary" : "ghost"}
              aria-pressed={source === option}
              onClick={() => setChosen(option)}
            >
              {SOURCE_NAMES[option]}
            </Button>
          ))}
        </div>
      )}

      <FormError message={error} />

      {source === "psn" && psn.loading ? (
        <LoadingRegion label="Cargando tu biblioteca de PlayStation" className="flex gap-1 overflow-hidden">
          {Array.from({ length: 14 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-11 shrink-0 md:h-72" />
          ))}
        </LoadingRegion>
      ) : source === "psn" && psn.failed ? (
        <LoadError message="No se pudo cargar tu biblioteca de PlayStation. Revisa que tu lista de juegos sea pública." />
      ) : games.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted">No hay juegos en esta biblioteca.</p>
      ) : (
        <Shelf key={source} games={games} collection={collection} onAdd={onAdd} busyKey={busyKey} />
      )}
    </section>
  )
}
