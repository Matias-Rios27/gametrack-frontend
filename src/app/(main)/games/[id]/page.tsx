"use client"

import { use, useCallback, useMemo, useState } from "react"
import Link from "next/link"
import { Edit, PenLine, RefreshCw } from "lucide-react"
import { DiaryEntryCard } from "@/components/diary/DiaryEntryCard"
import EditDiaryModal from "@/components/diary/EditDiaryModal"
import EditGameModal from "@/components/games/EditGameModal"
import { GameHoloCover } from "@/components/games/GameHoloCover"
import { StatusBadge } from "@/components/games/StatusBadge"
import { SagaPanel } from "@/components/timeline/SagaPanel"
import { Button, buttonVariants } from "@/components/ui/Button"
import { EmptyState } from "@/components/ui/EmptyState"
import { FormError } from "@/components/ui/FormError"
import { LoadError } from "@/components/ui/LoadError"
import { PageHeader } from "@/components/ui/PageHeader"
import { GameDetailSkeleton } from "@/components/ui/PageSkeletons"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { SectionHeader } from "@/components/ui/SectionHeader"
import AddToWishlistButton from "@/components/wishlist/AddToWishlistButton"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { useSagaDetection } from "@/hooks/useSagaDetection"
import { useSteamSync } from "@/hooks/useSteamSync"
import { formatDate } from "@/lib/dates"
import { deleteDiaryEntry, getGameDiary, type DiarioEntry } from "@/lib/services/diary"
import { getUserGame, type SagaFields } from "@/lib/services/games"

export default function GameDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { user, userData } = useAuth()
  const uid = user?.uid
  const [editingGame, setEditingGame] = useState(false)
  const [editingEntry, setEditingEntry] = useState<DiarioEntry | null>(null)
  const [deleteError, setDeleteError] = useState("")

  const load = useCallback(async () => {
    const game = await getUserGame(id)
    return { game, entries: game ? await getGameDiary(id) : [] }
  }, [id])
  const { data, failed, loading, setData } = useLoad(uid ? load : null)
  const game = data?.game ?? null
  const entries = data?.entries ?? []

  const onSynced = useCallback(
    (stats: { horas_jugadas: number; progreso?: number }) =>
      setData((current) => ({ ...current, game: current.game && { ...current.game, ...stats } })),
    [setData]
  )
  const steam = useSteamSync(game, userData?.steamId, onSynced)

  const onDetected = useCallback(
    (updates: Map<string, SagaFields>) =>
      setData((current) => ({ ...current, game: current.game && { ...current.game, ...updates.get(current.game.id!) } })),
    [setData]
  )
  useSagaDetection(
    useMemo(() => (game ? [game] : null), [game]),
    onDetected
  )

  const handleDeleteEntry = async (entryId: string) => {
    if (!window.confirm("¿Eliminar esta entrada del diario?")) return
    setDeleteError("")
    try {
      await deleteDiaryEntry(entryId)
      setData((current) => ({ ...current, entries: current.entries.filter((entry) => entry.id !== entryId) }))
    } catch (error) {
      console.error("Error al eliminar la entrada", error)
      setDeleteError("No se pudo eliminar la entrada.")
    }
  }

  if (loading) return <GameDetailSkeleton />
  if (failed) return <LoadError message="No se pudo cargar el juego." />
  if (!game) {
    return (
      <EmptyState message="No se encontró este juego en tu colección.">
        <Link href="/games" className={buttonVariants({ variant: "secondary" })}>
          Volver a mis juegos
        </Link>
      </EmptyState>
    )
  }

  const title = game.juego?.titulo || "Juego sin título"
  const details = [
    ["Horas jugadas", `${game.horas_jugadas || 0} h`],
    ["Inicio", game.fecha_inicio ? `${formatDate(game.fecha_inicio)} ${game.hora_inicio || ""}` : "Sin fecha"],
    ["Plataforma", game.juego?.plataforma || "Sin plataforma"],
    ["Género", game.juego?.genero || "Sin género"],
  ]

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={title}
        back={{ href: "/games", label: "Volver a mis juegos" }}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => setEditingGame(true)}>
              <Edit aria-hidden="true" className="h-4 w-4" />
              Editar
            </Button>
            <AddToWishlistButton gameId={game.id_juego} />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        <aside className="space-y-6">
          <GameHoloCover
            title={title}
            estado={game.estado}
            portadaUrl={game.juego?.portada_url}
            steamAppid={game.steam_appid ?? game.juego?.steam_appid}
          />
          <dl className="space-y-4 rounded-xl border border-border bg-surface p-6">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
                <dd className="mt-1 font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>

        <div className="space-y-8 md:col-span-2">
          <div className="space-y-4">
            <StatusBadge estado={game.estado} />
            <p className="leading-relaxed text-muted">{game.juego?.descripcion || "Sin descripción."}</p>
            {game.motivo_estado && (game.estado === "pausado" || game.estado === "abandonado") && (
              <p className="rounded-md border border-warning/40 bg-warning/10 p-4 text-sm">
                <span className="font-semibold">Motivo: </span>
                {game.motivo_estado}
              </p>
            )}
          </div>

          <section aria-label="Progreso" className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-4">
              <p className="display-title text-3xl">{game.progreso || 0}%</p>
              {steam.canSync && (
                <Button variant="ghost" size="sm" onClick={steam.sync} disabled={steam.syncing}>
                  <RefreshCw aria-hidden="true" className={`h-4 w-4 ${steam.syncing ? "animate-spin" : ""}`} />
                  {steam.syncing ? "Sincronizando" : "Sincronizar con Steam"}
                </Button>
              )}
            </div>
            <ProgressBar value={game.progreso || 0} label="Progreso general" className="mt-3" />
            {game.steam_appid && <p className="mt-2 text-xs text-muted">Basado en logros de Steam</p>}
            {steam.error && (
              <p role="status" className="mt-3 text-sm text-warning">
                {steam.error}
              </p>
            )}
          </section>

          {game.saga_nombre && (
            <section aria-labelledby="saga-title">
              <SectionHeader id="saga-title" title={`Saga ${game.saga_nombre}`} />
              <SagaPanel sagaId={game.saga_id} name={game.saga_nombre} />
            </section>
          )}

          <section aria-labelledby="diary-title">
            <SectionHeader id="diary-title" title={`Diario (${entries.length})`} />
            <div className="space-y-4">
              <Link href="/diary/new" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                <PenLine aria-hidden="true" className="h-4 w-4" />
                Añadir entrada
              </Link>
              <FormError message={deleteError} />
              {entries.length === 0 ? (
                <EmptyState message="Aún no hay entradas para este juego." />
              ) : (
                entries.map((entry) => (
                  <DiaryEntryCard
                    key={entry.id}
                    entry={entry}
                    onEdit={() => setEditingEntry(entry)}
                    onDelete={() => entry.id && handleDeleteEntry(entry.id)}
                  />
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {editingGame && (
        <EditGameModal game={game} onClose={() => setEditingGame(false)} onSaved={() => window.location.reload()} />
      )}
      {editingEntry && (
        <EditDiaryModal
          entry={editingEntry}
          onClose={() => setEditingEntry(null)}
          onSaved={(changes) => {
            setData((current) => ({
              ...current,
              entries: current.entries.map((entry) => (entry.id === editingEntry.id ? { ...entry, ...changes } : entry)),
            }))
            setEditingEntry(null)
          }}
        />
      )}
    </div>
  )
}
