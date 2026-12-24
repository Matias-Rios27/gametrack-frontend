"use client"

import { useState } from "react"
import Link from "next/link"
import { PenLine, Play, Plus } from "lucide-react"
import { Suggestions, type SuggestionsProps } from "@/components/dashboard/Suggestions"
import SplitText from "@/components/reactbits/SplitText"
import { buttonVariants } from "@/components/ui/Button"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { appidOf, titleOf } from "@/lib/game-display"
import type { UsuarioJuego } from "@/lib/services/games"
import { steamHeroUrl } from "@/lib/steam"

interface ContinueHeroProps extends SuggestionsProps {
  game?: UsuarioJuego
}

// Fondo del hero: arte horizontal de Steam o la portada desenfocada
function HeroBackdrop({ src, blur }: { src?: string | null; blur: boolean }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return <div aria-hidden="true" className="absolute inset-0 -z-20 bg-gradient-to-br from-surface-2 via-surface to-bg" />
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- arte de Steam o portada del usuario
    <img
      src={src}
      alt=""
      onError={() => setFailed(true)}
      className={`absolute inset-0 -z-20 h-full w-full object-cover ${blur ? "scale-110 blur-md" : ""}`}
    />
  )
}

// Hero vacio: invita a la accion principal
function EmptyHero(props: SuggestionsProps) {
  return (
    <section aria-labelledby="hero-title" className="rounded-2xl border border-border bg-surface p-8 md:p-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-text">Tu backlog</p>
      <h1 id="hero-title" className="display-title mt-4 max-w-2xl text-5xl md:text-6xl">
        No tienes ningún juego en curso
      </h1>
      <p className="mt-4 max-w-lg text-muted">
        Añade un juego o impórtalo desde tu biblioteca de Steam y aquí verás tus horas y tu progreso.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/games/add" className={buttonVariants({ size: "lg" })}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          Añadir juego
        </Link>
        <Link href="/games" className={buttonVariants({ variant: "secondary", size: "lg" })}>
          Ver mis juegos
        </Link>
      </div>
      <div className="mt-10">
        <Suggestions {...props} />
      </div>
    </section>
  )
}

// Hero del dashboard: el juego activo mas reciente a pantalla completa
export function ContinueHero({ game, ...props }: ContinueHeroProps) {
  if (!game) return <EmptyHero {...props} />

  const title = titleOf(game)
  const appid = appidOf(game)
  const background = appid ? steamHeroUrl(appid) : game.juego?.portada_url
  const meta = [game.juego?.plataforma || "PC", `${game.horas_jugadas || 0} h jugadas`, game.juego?.genero].filter(Boolean)

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden rounded-2xl border border-border">
      <HeroBackdrop src={background} blur={!appid} />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/90 via-black/75 to-black/60 md:via-black/65 md:to-black/10" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

      <div className="flex min-h-[460px] flex-col justify-end gap-10 p-6 text-white md:min-h-[520px] md:p-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Continuar jugando</p>
          <h1 id="hero-title" className="display-title mt-4 text-5xl md:text-7xl">
            <SplitText text={title} tag="span" textAlign="left" trigger="load" splitType="words, chars" delay={25} duration={0.9} />
          </h1>

          <ul className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
            {meta.map((item, i) => (
              <li key={item} className="flex items-center gap-3">
                {i > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-white/50" />}
                {item}
              </li>
            ))}
          </ul>

          {typeof game.progreso === "number" && (
            <div className="mt-6 max-w-sm">
              <div className="mb-2 flex justify-between text-xs uppercase tracking-wider text-white/80">
                <span>Progreso</span>
                <span className="font-semibold text-white">{game.progreso}%</span>
              </div>
              <ProgressBar value={game.progreso} label={`Progreso de ${title}`} className="bg-white/20" />
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/games/${game.id}`} className={buttonVariants({ size: "lg" })}>
              <Play aria-hidden="true" className="h-4 w-4" />
              Ver progreso
            </Link>
            <Link href="/diary/new" className={buttonVariants({ variant: "secondary", size: "lg", className: "text-white" })}>
              <PenLine aria-hidden="true" className="h-4 w-4" />
              Escribir en el diario
            </Link>
          </div>
        </div>

        <Suggestions {...props} overImage />
      </div>
    </section>
  )
}
