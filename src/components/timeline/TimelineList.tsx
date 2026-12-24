"use client"

import { useRef } from "react"
import { ChevronDown, ChevronUp, GripVertical, X } from "lucide-react"
import { MotionConfig, Reorder, useDragControls } from "motion/react"
import { TimelineCard } from "@/components/timeline/TimelineCard"
import { Button } from "@/components/ui/Button"
import { SectionHeader } from "@/components/ui/SectionHeader"
import { titleOf } from "@/lib/game-display"
import type { UsuarioJuego } from "@/lib/services/games"
import { moveId, sameSaga } from "@/lib/timeline"
import { cn } from "@/lib/utils"

interface ItemProps {
  game: UsuarioJuego
  position: number
  // Une la tarjeta con la siguiente cuando son de la misma saga
  linked: boolean
  first: boolean
  last: boolean
  onMove: (step: -1 | 1) => void
  onDrop: () => void
  onRemove?: () => void
}

function TimelineItem({ game, position, linked, first, last, onMove, onDrop, onRemove }: ItemProps) {
  // El arrastre sale solo del asa: así la tarjeta se puede pulsar y la página desplazar
  const controls = useDragControls()
  const title = titleOf(game)

  return (
    <Reorder.Item value={game.id!} dragListener={false} dragControls={controls} onDragEnd={onDrop} className="relative">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface p-3">
        <span
          aria-hidden="true"
          onPointerDown={(e) => controls.start(e)}
          className="flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center text-muted active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5" />
        </span>
        <span className="display-title w-7 shrink-0 text-xl text-muted">{position}</span>
        <TimelineCard game={game} variant="row" />
        <div className="flex shrink-0 flex-col sm:flex-row">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Subir ${title}`}
            aria-disabled={first}
            onClick={() => onMove(-1)}
            className="aria-disabled:opacity-30"
          >
            <ChevronUp aria-hidden="true" className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Bajar ${title}`}
            aria-disabled={last}
            onClick={() => onMove(1)}
            className="aria-disabled:opacity-30"
          >
            <ChevronDown aria-hidden="true" className="h-5 w-5" />
          </Button>
          {onRemove && (
            <Button variant="ghost" size="icon" aria-label={`Quitar ${title} de la línea`} onClick={onRemove} className="hover:text-danger">
              <X aria-hidden="true" className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
      <span aria-hidden="true" className={cn("mx-auto block h-3 w-0.5", !last && (linked ? "bg-primary" : "bg-border"))} />
    </Reorder.Item>
  )
}

interface TimelineListProps {
  id: string
  title: string
  empty: string
  games: UsuarioJuego[]
  // Número del primer juego de este grupo dentro de la línea
  start: number
  // Orden nuevo mientras se arrastra
  onReorder: (ids: string[]) => void
  // Orden definitivo, listo para guardar
  onCommit: (ids: string[], moved?: string) => void
  onRemove?: (game: UsuarioJuego) => void
}

export function TimelineList({ id, title, empty, games, start, onReorder, onCommit, onRemove }: TimelineListProps) {
  const ids = games.map((game) => game.id!)
  const dragged = useRef<string[] | null>(null)

  return (
    <section aria-labelledby={id}>
      <SectionHeader id={id} title={title} />
      {games.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted">{empty}</p>
      ) : (
        <MotionConfig reducedMotion="user">
          <Reorder.Group
            as="ol"
            axis="y"
            values={ids}
            onReorder={(next: string[]) => {
              dragged.current = next
              onReorder(next)
            }}
          >
            {games.map((game, i) => (
              <TimelineItem
                key={game.id}
                game={game}
                position={start + i}
                linked={Boolean(games[i + 1]) && sameSaga(game, games[i + 1])}
                first={i === 0}
                last={i === games.length - 1}
                onMove={(step) => {
                  const next = moveId(ids, game.id!, step)
                  if (next !== ids) onCommit(next, game.id)
                }}
                onDrop={() => {
                  if (!dragged.current) return
                  onCommit(dragged.current)
                  dragged.current = null
                }}
                onRemove={onRemove && (() => onRemove(game))}
              />
            ))}
          </Reorder.Group>
        </MotionConfig>
      )}
    </section>
  )
}
