"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import { StatusBadge } from "@/components/games/StatusBadge"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { FormError } from "@/components/ui/FormError"
import { GameCover } from "@/components/ui/GameCover"
import { LoadError } from "@/components/ui/LoadError"
import { ListSkeleton } from "@/components/ui/PageSkeletons"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { coverOf, titleOf } from "@/lib/game-display"
import { findOwned } from "@/lib/library"
import type { SagaGame } from "@/lib/saga"
import { getUserGames, importGame, type UsuarioJuego } from "@/lib/services/games"
import { fetchSaga } from "@/lib/services/sagas"
import { addGameToWishlist, getUserWishlist } from "@/lib/services/wishlist"
import { titleKey } from "@/lib/text"

interface Row {
  key: string
  name: string
  cover: string | null
  year: string | null
  released: boolean
  position: number | null
  owned?: UsuarioJuego
  wished: boolean
  entry?: SagaGame
}

interface SagaPanelProps {
  // null en las sagas escritas a mano
  sagaId?: string | null
  name: string
  onChanged?: () => void
}

// La saga en orden: lo que tienes, lo terminado y lo que falta
export function SagaPanel({ sagaId, name, onChanged }: SagaPanelProps) {
  const { user } = useAuth()
  const uid = user?.uid
  const [busy, setBusy] = useState("")
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    const [saga, games, wishlist] = await Promise.all([
      // Sin IGDB se muestran solo los juegos propios
      sagaId ? fetchSaga(sagaId).catch(() => null) : null,
      getUserGames(uid!),
      getUserWishlist(uid!),
    ])

    const wished = new Set(wishlist.map((item) => titleKey(item.juego?.titulo || "")))
    const today = new Date().toISOString().slice(0, 10)

    const rows: Row[] = (saga?.games ?? []).map((entry, i) => ({
      key: `igdb-${entry.igdbId}`,
      name: entry.name,
      cover: entry.cover,
      year: entry.releaseDate?.slice(0, 4) ?? null,
      released: Boolean(entry.releaseDate && entry.releaseDate <= today),
      position: i + 1,
      owned: findOwned(games, { name: entry.name, igdbId: entry.igdbId, steamAppid: entry.steamAppid }),
      wished: wished.has(titleKey(entry.name)),
      entry,
    }))

    // Juegos propios de la saga que la lista no trae
    const listed = new Set(rows.map((row) => row.owned?.id))
    const own = games
      .filter((game) => titleKey(game.saga_nombre || "") === titleKey(name) && !listed.has(game.id))
      .sort((a, b) => (a.saga_orden ?? Infinity) - (b.saga_orden ?? Infinity))
      .map((game) => ({
        key: game.id!,
        name: titleOf(game),
        cover: coverOf(game),
        year: null,
        released: true,
        position: game.saga_orden ?? null,
        owned: game,
        wished: false,
      }))

    return [...rows, ...own]
  }, [uid, sagaId, name])

  const { data: rows, failed, loading, reload } = useLoad(uid ? load : null)

  const run = async (row: Row, action: () => Promise<unknown>) => {
    setError("")
    setBusy(row.key)
    try {
      await action()
      reload()
      onChanged?.()
    } catch (err) {
      console.error("Error al actualizar la saga", err)
      setError(`No se pudo añadir ${row.name}.`)
    } finally {
      setBusy("")
    }
  }

  const queue = (row: Row) =>
    run(row, () =>
      importGame(
        uid!,
        row.owned
          ? { titulo: titleOf(row.owned), steam_appid: row.owned.steam_appid, psn_id: row.owned.psn_id, igdb_id: row.owned.igdb_id }
          : { titulo: row.name, portada_url: row.cover, steam_appid: row.entry?.steamAppid, igdb_id: row.entry?.igdbId },
        row.owned ? {} : { saga_id: sagaId ?? null, saga_nombre: name, saga_orden: row.position, saga_total: rows?.length ?? null }
      )
    )

  const wish = (row: Row) =>
    run(row, () => addGameToWishlist(uid!, { titulo: row.name, portada_url: row.cover, steam_appid: row.entry?.steamAppid }))

  if (loading) return <ListSkeleton label={`Cargando la saga ${name}`} rows={3} />
  if (failed) return <LoadError message="No se pudo cargar la saga." />

  return (
    <div className="space-y-3">
      <FormError message={error} />
      <ol className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {rows?.map((row) => {
          const canQueue = row.released && (!row.owned || row.owned.estado === "pausado" || row.owned.estado === "abandonado")
          return (
            <li key={row.key} className="flex flex-wrap items-center gap-3 p-3">
              <span className="display-title w-7 shrink-0 text-lg text-muted">{row.position ?? "-"}</span>
              <GameCover src={row.cover} title={row.name} decorative className="h-16 w-12 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1 basis-40">
                {row.owned ? (
                  <Link href={`/games/${row.owned.id}`} className="block truncate font-semibold hover:underline">
                    {row.name}
                  </Link>
                ) : (
                  <p className="truncate font-semibold">{row.name}</p>
                )}
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  {row.year}
                  {row.owned ? (
                    <StatusBadge estado={row.owned.estado} />
                  ) : (
                    <Badge variant={row.wished ? "info" : "outline"}>{row.wished ? "En wishlist" : "Te falta"}</Badge>
                  )}
                </p>
              </div>
              <div className="ml-auto flex gap-2">
                {canQueue && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy === row.key}
                    onClick={() => queue(row)}
                    aria-label={`Añadir ${row.name} a la línea`}
                  >
                    A la línea
                  </Button>
                )}
                {!row.owned && !row.wished && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy === row.key}
                    onClick={() => wish(row)}
                    aria-label={`Añadir ${row.name} a la wishlist`}
                  >
                    Wishlist
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
