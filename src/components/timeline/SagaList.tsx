"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { SagaPanel } from "@/components/timeline/SagaPanel"
import { ListSkeleton } from "@/components/ui/PageSkeletons"
import { SectionHeader } from "@/components/ui/SectionHeader"
import type { UsuarioJuego } from "@/lib/services/games"
import { titleKey } from "@/lib/text"
import { cn } from "@/lib/utils"

interface SagaListProps {
  games: UsuarioJuego[]
  detecting: boolean
  onChanged: () => void
}

// Una fila por saga de la colección; la lista completa se pide al abrirla
export function SagaList({ games, detecting, onChanged }: SagaListProps) {
  const [open, setOpen] = useState("")

  const sagas = new Map<string, { name: string; sagaId: string | null; count: number }>()
  for (const game of games) {
    if (!game.saga_nombre) continue
    const key = titleKey(game.saga_nombre)
    const saga = sagas.get(key) ?? { name: game.saga_nombre, sagaId: null, count: 0 }
    sagas.set(key, { ...saga, sagaId: saga.sagaId ?? game.saga_id ?? null, count: saga.count + 1 })
  }

  return (
    <section aria-labelledby="sagas-title">
      <SectionHeader id="sagas-title" title="Tus sagas" />
      {sagas.size === 0 ? (
        detecting ? (
          <ListSkeleton label="Buscando las sagas de tus juegos" rows={2} />
        ) : (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted">
            Todavía no hay sagas. También puedes escribirlas al editar un juego.
          </p>
        )
      ) : (
        <ul className="space-y-3">
          {[...sagas].map(([key, saga]) => (
            <li key={key}>
              <button
                type="button"
                aria-expanded={open === key}
                onClick={() => setOpen(open === key ? "" : key)}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 text-left font-semibold transition-colors hover:border-primary/70"
              >
                <span className="min-w-0 truncate">{saga.name}</span>
                <span className="flex shrink-0 items-center gap-3 text-xs font-normal text-muted">
                  {saga.count} en tu colección
                  <ChevronDown aria-hidden="true" className={cn("h-5 w-5 transition-transform", open === key && "rotate-180")} />
                </span>
              </button>
              {open === key && (
                <div className="mt-3">
                  <SagaPanel sagaId={saga.sagaId} name={saga.name} onChanged={onChanged} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
