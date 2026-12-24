import Link from "next/link"
import { Edit2, Star, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { formatDate } from "@/lib/dates"
import type { DiarioEntry } from "@/lib/services/diary"

interface DiaryEntryCardProps {
  entry: DiarioEntry
  // En el diario general se muestra el juego al que pertenece
  gameTitle?: string
  onEdit: () => void
  onDelete: () => void
}

export function DiaryEntryCard({ entry, gameTitle, onEdit, onDelete }: DiaryEntryCardProps) {
  const name = entry.titulo || `la entrada del ${formatDate(entry.fecha)}`

  return (
    <article className="rounded-xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {gameTitle && (
            <Link href={`/games/${entry.id_usuario_juego}`} className="font-semibold text-primary-text hover:underline">
              {gameTitle}
            </Link>
          )}
          <p className="text-xs uppercase tracking-wider text-muted">{formatDate(entry.fecha)}</p>
        </div>
        <div className="flex shrink-0">
          <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Editar ${name}`}>
            <Edit2 aria-hidden="true" className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onDelete} aria-label={`Eliminar ${name}`} className="hover:text-danger">
            <Trash2 aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {entry.titulo && <h3 className="mt-2 font-semibold">{entry.titulo}</h3>}
      {Boolean(entry.valoracion) && (
        <p role="img" aria-label={`Valoración: ${entry.valoracion} de 5`} className="mt-1 flex gap-0.5">
          {[1, 2, 3, 4, 5].map((value) => (
            <Star
              key={value}
              aria-hidden="true"
              className={`h-4 w-4 ${value <= entry.valoracion! ? "fill-warning text-warning" : "text-muted"}`}
            />
          ))}
        </p>
      )}
      <p className="mt-2 whitespace-pre-wrap text-sm">{entry.contenido}</p>
    </article>
  )
}
