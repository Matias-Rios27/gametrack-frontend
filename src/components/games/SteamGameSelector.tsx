"use client"

import { useCallback, useState } from "react"
import { Search } from "lucide-react"
import { GameCover } from "@/components/ui/GameCover"
import { Input } from "@/components/ui/Input"
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton"
import { useLoad } from "@/hooks/useLoad"
import { fetchSteamLibrary, steamCoverUrl, toHours } from "@/lib/steam"

export interface SteamSelection {
  appid: number
  name: string
  coverUrl: string
  hours: number
}

interface SteamGameSelectorProps {
  steamId: string
  onSelectGame: (game: SteamSelection) => void
}

export function SteamGameSelector({ steamId, onSelectGame }: SteamGameSelectorProps) {
  const [search, setSearch] = useState("")
  const load = useCallback(() => fetchSteamLibrary(steamId), [steamId])
  const { data, loading } = useLoad(load)

  if (loading) {
    return (
      <LoadingRegion label="Cargando tu biblioteca de Steam" className="grid grid-cols-3 gap-4 md:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[2/3] w-full rounded-lg" />
        ))}
      </LoadingRegion>
    )
  }

  const games = [...(data ?? [])]
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
    .filter((game) => game.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <Input
          type="search"
          aria-label="Buscar en tu biblioteca de Steam"
          placeholder="Buscar en tu biblioteca"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {games.length === 0 ? (
        <p role="status" className="py-8 text-center text-muted">
          {search ? "No hay juegos con ese nombre." : "No se encontraron juegos. Revisa que tu perfil de Steam sea público."}
        </p>
      ) : (
        <ul className="grid max-h-[400px] grid-cols-3 gap-4 overflow-y-auto p-1 md:grid-cols-5">
          {games.map((game) => (
            <li key={game.appid}>
              <button
                type="button"
                onClick={() =>
                  onSelectGame({
                    appid: game.appid,
                    name: game.name,
                    coverUrl: steamCoverUrl(game.appid),
                    hours: toHours(game.playtime_forever),
                  })
                }
                className="group block w-full rounded-lg text-left"
              >
                <GameCover src={steamCoverUrl(game.appid)} title={game.name} decorative className="aspect-[2/3] border border-border group-hover:border-primary" />
                <span className="mt-2 block truncate text-sm font-medium">{game.name}</span>
                <span className="block text-xs text-muted">{toHours(game.playtime_forever)} h jugadas</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
