"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import { Plus, Search } from "lucide-react"
import { STATUS_LABELS, StatusBadge } from "@/components/games/StatusBadge"
import { buttonVariants } from "@/components/ui/Button"
import { EmptyState } from "@/components/ui/EmptyState"
import { GameCover } from "@/components/ui/GameCover"
import { Input } from "@/components/ui/Input"
import { LoadError } from "@/components/ui/LoadError"
import { PageHeader } from "@/components/ui/PageHeader"
import { CoverGridSkeleton } from "@/components/ui/PageSkeletons"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { Select } from "@/components/ui/Select"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { getUserGames, type Estado, type UsuarioJuego } from "@/lib/services/games"
import { steamCoverUrl } from "@/lib/steam"

// Búsqueda sin distinguir mayúsculas ni tildes
const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

function GameCard({ game }: { game: UsuarioJuego }) {
  const title = game.juego?.titulo || "Juego sin título"
  const appid = game.steam_appid ?? game.juego?.steam_appid
  const cover = game.juego?.portada_url || (appid ? steamCoverUrl(appid) : null)

  return (
    <Link href={`/games/${game.id}`} className="group block rounded-lg">
      <div className="transition-transform duration-200 group-hover:-translate-y-0.5">
        <GameCover src={cover} title={title} decorative className="aspect-[2/3] border border-border group-hover:border-primary/70" />
      </div>
      <h2 className="mt-3 truncate font-semibold">{title}</h2>
      <div className="mt-2 flex items-center justify-between gap-2">
        <StatusBadge estado={game.estado} />
        <span className="text-xs text-muted">{game.horas_jugadas || 0} h</span>
      </div>
      <ProgressBar value={game.progreso || 0} label={`Progreso de ${title}`} className="mt-3" />
    </Link>
  )
}

export default function GamesPage() {
  const { user } = useAuth()
  const uid = user?.uid
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<Estado | "todos">("todos")

  const load = useCallback(() => getUserGames(uid!), [uid])
  const { data: games, failed, loading } = useLoad(uid ? load : null)

  const visible = (games ?? []).filter(
    (game) =>
      (status === "todos" || game.estado === status) &&
      normalize(game.juego?.titulo || "").includes(normalize(search.trim()))
  )

  const addLink = (
    <Link href="/games/add" className={buttonVariants({ variant: "secondary" })}>
      <Plus aria-hidden="true" className="h-4 w-4" />
      Añadir juego
    </Link>
  )

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Mis juegos" description="Tu colección y el avance de cada partida." action={addLink} />

      {loading ? (
        <CoverGridSkeleton label="Cargando tus juegos" />
      ) : failed ? (
        <LoadError message="No se pudieron cargar tus juegos." />
      ) : !games?.length ? (
        <EmptyState message="Aún no has añadido ningún juego a tu colección.">{addLink}</EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                type="search"
                aria-label="Buscar juegos por título"
                placeholder="Buscar juegos"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              aria-label="Filtrar por estado"
              value={status}
              onChange={(e) => setStatus(e.target.value as Estado | "todos")}
              className="sm:w-56"
            >
              <option value="todos">Todos los estados</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          {visible.length === 0 ? (
            <p role="status" className="py-16 text-center text-muted">
              Ningún juego coincide con la búsqueda.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visible.map((game) => (
                <li key={game.id}>
                  <GameCard game={game} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
