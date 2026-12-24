import Link from "next/link"
import { TimelineCard } from "@/components/timeline/TimelineCard"
import { buttonVariants } from "@/components/ui/Button"
import { CoverRail } from "@/components/ui/CoverRail"
import { SectionHeader } from "@/components/ui/SectionHeader"
import { sameSaga, type Timeline } from "@/lib/timeline"
import { cn } from "@/lib/utils"

// Línea horizontal del inicio; el trazo de acento une juegos seguidos de una misma saga
export function TimelineRail({ line }: { line: Timeline }) {
  const games = [...line.playing, ...line.queued]

  return (
    <section aria-labelledby="timeline-title">
      <SectionHeader id="timeline-title" title="Tu línea de juego" action={{ label: "Ver línea", href: "/timeline" }} />

      {games.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-muted">Marca juegos como Jugando o Por jugar y ordénalos aquí.</p>
          <Link href="/timeline" className={buttonVariants({ variant: "secondary", size: "sm", className: "mt-4" })}>
            Armar mi línea
          </Link>
        </div>
      ) : (
        <CoverRail label="Línea de juego" ordered>
          {games.map((game, i) => {
            const playing = i < line.playing.length
            const heading = i === line.playing.length ? "Sigue" : i === 0 ? "Jugando ahora" : null
            const next = games[i + 1]

            return (
              <li key={game.id} className="w-36 shrink-0 snap-start md:w-40">
                <p className="h-4 text-xs font-semibold uppercase tracking-wider text-muted">{heading}</p>
                <div aria-hidden="true" className="relative my-3 h-3">
                  {next && (
                    <span
                      className={cn("absolute -right-4 left-1.5 top-[5px] h-0.5", sameSaga(game, next) ? "bg-primary" : "bg-border")}
                    />
                  )}
                  <span
                    className={cn(
                      "absolute left-0 top-0 h-3 w-3 rounded-full border-2",
                      playing ? "border-primary bg-primary" : "border-muted bg-bg"
                    )}
                  />
                </div>
                <TimelineCard game={game} />
              </li>
            )
          })}
        </CoverRail>
      )}
    </section>
  )
}
