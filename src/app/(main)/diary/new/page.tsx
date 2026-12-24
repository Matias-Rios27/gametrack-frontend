"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Star } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/Button"
import { Field } from "@/components/ui/Field"
import { FormError } from "@/components/ui/FormError"
import { Input } from "@/components/ui/Input"
import { PageHeader } from "@/components/ui/PageHeader"
import { Select } from "@/components/ui/Select"
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton"
import { Textarea } from "@/components/ui/Textarea"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { addDiaryEntry } from "@/lib/services/diary"
import { getUserGames } from "@/lib/services/games"

export default function NewDiaryEntryPage() {
  const router = useRouter()
  const { user } = useAuth()
  const uid = user?.uid
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [rating, setRating] = useState(0)

  const load = useCallback(() => getUserGames(uid!), [uid])
  const { data: games, failed, loading } = useLoad(uid ? load : null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)

    setSaving(true)
    setError("")
    try {
      await addDiaryEntry({
        id_usuario_juego: form.get("id_usuario_juego") as string,
        fecha: form.get("fecha") as string,
        contenido: form.get("contenido") as string,
        titulo: (form.get("titulo") as string).trim(),
        valoracion: rating,
      })
      router.push("/diary")
    } catch (err) {
      console.error("Error al guardar la entrada del diario", err)
      setError("No se pudo guardar la entrada. Inténtalo de nuevo.")
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader title="Nueva entrada" description="Cuenta cómo fue tu partida." back={{ href: "/diary", label: "Volver al diario" }} />

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-border bg-surface p-6 md:p-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {loading ? (
            <LoadingRegion label="Cargando tus juegos">
              <Skeleton className="mb-2 h-4 w-16" />
              <Skeleton className="h-11 w-full" />
            </LoadingRegion>
          ) : (
            <Field id="entry-game" label="Juego">
              <Select id="entry-game" name="id_usuario_juego" required defaultValue="">
                <option value="" disabled>
                  {games?.length ? "Selecciona un juego" : "No tienes juegos en tu lista"}
                </option>
                {games?.map((game) => (
                  <option key={game.id} value={game.id}>
                    {game.juego?.titulo || "Juego sin título"}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field id="entry-date" label="Fecha">
            {/* Fecha local: en UTC se adelanta un día por las noches */}
            <Input id="entry-date" name="fecha" type="date" required defaultValue={new Date().toLocaleDateString("en-CA")} />
          </Field>
        </div>

        <Field id="entry-title" label="Título (opcional)">
          <Input id="entry-title" name="titulo" placeholder="Ej. Por fin cayó el jefe final" />
        </Field>
        <Field id="entry-content" label="Qué pasó">
          <Textarea id="entry-content" name="contenido" rows={6} required />
        </Field>

        <fieldset>
          <legend className="text-sm font-medium">Valoración de la sesión (opcional)</legend>
          <div className="mt-1.5 flex gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-md hover:bg-surface-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary"
              >
                <input type="radio" name="valoracion" value={value} checked={rating === value} onChange={() => setRating(value)} className="sr-only" />
                <span className="sr-only">{value} de 5</span>
                <Star aria-hidden="true" className={`h-7 w-7 ${value <= rating ? "fill-warning text-warning" : "text-muted"}`} />
              </label>
            ))}
          </div>
        </fieldset>

        <FormError message={failed ? "No se pudieron cargar tus juegos." : error} />

        <div className="flex justify-end gap-3 border-t border-border pt-5">
          <Link href="/diary" className={buttonVariants({ variant: "ghost" })}>
            Cancelar
          </Link>
          <Button type="submit" disabled={saving || loading}>
            {saving ? "Guardando" : "Guardar entrada"}
          </Button>
        </div>
      </form>
    </div>
  )
}
