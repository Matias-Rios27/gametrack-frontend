import Link from "next/link"
import { StatusBadge } from "@/components/games/StatusBadge"
import { GameCover } from "@/components/ui/GameCover"
import { coverOf, titleOf } from "@/lib/game-display"
import type { UsuarioJuego } from "@/lib/services/games"
import { sagaLabel } from "@/lib/timeline"
import { cn } from "@/lib/utils"

// Mini tarjeta que lleva a la ficha: "tile" en el carril y "row" en la lista
export function TimelineCard({ game, variant = "tile" }: { game: UsuarioJuego; variant?: "tile" | "row" }) {
  const title = titleOf(game)
  const saga = sagaLabel(game)
  const row = variant === "row"
  const progress = [`${game.horas_jugadas || 0} h`, game.progreso ? `${game.progreso}%` : null].filter(Boolean).join(" · ")

  return (
    <Link href={`/games/${game.id}`} className={cn("group rounded-lg", row ? "flex min-w-0 flex-1 items-center gap-3" : "block")}>
      <GameCover
        src={coverOf(game)}
        title={title}
        decorative
        className={cn(
          "border border-border transition-colors group-hover:border-primary/70",
          row ? "h-20 w-[60px] shrink-0 rounded-md" : "aspect-[3/4]"
        )}
      />
      <span className={cn("block min-w-0", row ? "flex-1" : "mt-2")}>
        <span className={cn("text-sm font-semibold", row ? "line-clamp-2" : "block truncate")}>{title}</span>
        {saga && <span className="block truncate text-xs text-primary-text">{saga}</span>}
        <span className="mt-1.5 flex flex-wrap items-center gap-2">
          <StatusBadge estado={game.estado} />
          <span className="text-xs text-muted">{progress}</span>
        </span>
      </span>
    </Link>
  )
}
