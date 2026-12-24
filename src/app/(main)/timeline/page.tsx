"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import { Plus } from "lucide-react"
import { STATUS_LABELS } from "@/components/games/StatusBadge"
import { SagaList } from "@/components/timeline/SagaList"
import { TimelineList } from "@/components/timeline/TimelineList"
import { Button, buttonVariants } from "@/components/ui/Button"
import { Field } from "@/components/ui/Field"
import { FormError } from "@/components/ui/FormError"
import { LoadError } from "@/components/ui/LoadError"
import { PageHeader } from "@/components/ui/PageHeader"
import { ListSkeleton } from "@/components/ui/PageSkeletons"
import { Select } from "@/components/ui/Select"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { useSagaDetection } from "@/hooks/useSagaDetection"
import { titleOf } from "@/lib/game-display"
import { getUserGames, queueUserGame, saveTimelineOrder, updateUserGameStatus, type SagaFields, type UsuarioJuego } from "@/lib/services/games"
import { applyOrder, buildTimeline, timelineIds } from "@/lib/timeline"

export default function TimelinePage() {
  const { user } = useAuth()
  const uid = user?.uid
  const load = useCallback(() => getUserGames(uid!), [uid])
  const { data: games, failed, loading, setData, reload } = useLoad(uid ? load : null)
  const [error, setError] = useState("")
  const [announcement, setAnnouncement] = useState("")
  const [adding, setAdding] = useState("")

  const onDetected = useCallback(
    (updates: Map<string, SagaFields>) =>
      setData((current) => current.map((game) => ({ ...game, ...updates.get(game.id!) }))),
    [setData]
  )
  const detecting = useSagaDetection(games, onDetected)

  const line = buildTimeline(games ?? [])
  const inLine = new Set(timelineIds(line))
  const outside = (games ?? []).filter((game) => !inLine.has(game.id!))

  const run = async (action: () => Promise<void>, message: string) => {
    setError("")
    try {
      await action()
    } catch (err) {
      console.error(message, err)
      setError(message)
      reload()
    }
  }

  // Reordena un grupo y deja la línea completa con posiciones correlativas
  const fullOrder = (group: "playing" | "queued", ids: string[]) =>
    group === "playing"
      ? [...ids, ...line.queued.map((game) => game.id!)]
      : [...line.playing.map((game) => game.id!), ...ids]

  const preview = (group: "playing" | "queued") => (ids: string[]) =>
    setData((current) => applyOrder(current, fullOrder(group, ids)))

  const commit = (group: "playing" | "queued") => (ids: string[], moved?: string) => {
    const order = fullOrder(group, ids)
    setData((current) => applyOrder(current, order))
    const game = games?.find((item) => item.id === moved)
    if (game) setAnnouncement(`${titleOf(game)} quedó en la posición ${order.indexOf(game.id!) + 1}`)
    run(() => saveTimelineOrder(order), "No se pudo guardar el orden.")
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!adding) return
    run(async () => {
      await queueUserGame(adding, inLine.size)
      setAdding("")
      reload()
    }, "No se pudo añadir el juego a la línea.")
  }

  const handleRemove = (game: UsuarioJuego) =>
    run(async () => {
      await updateUserGameStatus(game.id!, "pausado")
      setAnnouncement(`${titleOf(game)} salió de la línea y quedó pausado`)
      reload()
    }, "No se pudo quitar el juego de la línea.")

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader
        title="Mi línea de juego"
        description="Arrastra o usa las flechas para ordenar lo que juegas y lo que sigue."
        back={{ href: "/", label: "Volver al inicio" }}
        action={
          <Link href="/games/add" className={buttonVariants({ variant: "secondary" })}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Juego nuevo
          </Link>
        }
      />

      <FormError message={error} />
      <p role="status" className="sr-only">
        {announcement}
      </p>

      {loading ? (
        <ListSkeleton label="Cargando tu línea de juego" />
      ) : failed ? (
        <LoadError message="No se pudo cargar tu línea de juego." />
      ) : (
        <>
          <TimelineList
            id="playing-title"
            title="Jugando ahora"
            empty="No tienes juegos en curso."
            games={line.playing}
            start={1}
            onReorder={preview("playing")}
            onCommit={commit("playing")}
          />
          <TimelineList
            id="queued-title"
            title="Sigue"
            empty="Añade juegos para decidir qué jugarás después."
            games={line.queued}
            start={line.playing.length + 1}
            onReorder={preview("queued")}
            onCommit={commit("queued")}
            onRemove={handleRemove}
          />

          {outside.length > 0 && (
            <form onSubmit={handleAdd} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-end">
              <Field id="add-to-line" label="Añadir desde tu colección" className="flex-1">
                <Select id="add-to-line" value={adding} onChange={(e) => setAdding(e.target.value)}>
                  <option value="">Elige un juego</option>
                  {outside.map((game) => (
                    <option key={game.id} value={game.id}>
                      {titleOf(game)} ({STATUS_LABELS[game.estado]})
                    </option>
                  ))}
                </Select>
              </Field>
              <Button type="submit" disabled={!adding}>
                Añadir a la línea
              </Button>
            </form>
          )}

          <SagaList games={games ?? []} detecting={detecting} onChanged={reload} />
        </>
      )}
    </div>
  )
}
