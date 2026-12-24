import Link from "next/link"
import { buttonVariants } from "@/components/ui/Button"
import { GameCover } from "@/components/ui/GameCover"
import type { LibraryGame } from "@/lib/library"
import type { Recommendation } from "@/lib/recommendations"
import { cn } from "@/lib/utils"

export interface SuggestionsProps {
  suggestions: Recommendation[]
  onAdd: (item: LibraryGame) => void
  busyKey: string
}

// Mini portadas con el motivo de cada sugerencia; "overImage" es para el hero oscuro
export function Suggestions({ suggestions, onAdd, busyKey, overImage = false }: SuggestionsProps & { overImage?: boolean }) {
  if (suggestions.length === 0) return null
  const soft = overImage ? "text-white/75" : "text-muted"

  return (
    <div>
      <h2 className={cn("mb-3 text-xs font-semibold uppercase tracking-wider", soft)}>Para seguir jugando</h2>
      <ul className="flex flex-wrap gap-3">
        {suggestions.map((suggestion) => (
          <li key={suggestion.key} className="flex w-28 flex-col">
            <GameCover src={suggestion.cover} title={suggestion.title} decorative className="aspect-[3/4]" />
            <p className="mt-2 truncate text-xs font-semibold">{suggestion.title}</p>
            <p className={cn("mb-2 line-clamp-2 min-h-8 text-[11px]", soft)}>{suggestion.reason}</p>
            {suggestion.userGameId ? (
              <Link
                href={`/games/${suggestion.userGameId}`}
                aria-label={`Ver la ficha de ${suggestion.title}`}
                className={buttonVariants({ variant: "secondary", size: "sm", className: cn("mt-auto", overImage && "text-white") })}
              >
                Ver ficha
              </Link>
            ) : (
              <button
                type="button"
                disabled={busyKey === suggestion.key}
                onClick={() => suggestion.item && onAdd(suggestion.item)}
                aria-label={`Añadir ${suggestion.title} a mi línea`}
                className={buttonVariants({ variant: "secondary", size: "sm", className: cn("mt-auto", overImage && "text-white") })}
              >
                A mi línea
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
