"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { SteamGameSelector, type SteamSelection } from "@/components/games/SteamGameSelector"
import { STATUS_LABELS } from "@/components/games/StatusBadge"
import { Button, buttonVariants } from "@/components/ui/Button"
import { Field } from "@/components/ui/Field"
import { FormError } from "@/components/ui/FormError"
import { Input } from "@/components/ui/Input"
import { PageHeader } from "@/components/ui/PageHeader"
import { Select } from "@/components/ui/Select"
import { SteamIcon } from "@/components/ui/SteamIcon"
import { Textarea } from "@/components/ui/Textarea"
import { useAuth } from "@/context/AuthContext"
import { addGame, addUserGame, type Estado } from "@/lib/services/games"

export default function AddGamePage() {
  const router = useRouter()
  const { user, userData } = useAuth()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [showSteam, setShowSteam] = useState(false)
  const [status, setStatus] = useState<Estado>("jugando")
  const [fields, setFields] = useState({ title: "", cover: "", platform: "", genre: "" })
  const [steamGame, setSteamGame] = useState<SteamSelection | null>(null)

  const bind = (name: keyof typeof fields) => ({
    id: name,
    value: fields[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setFields((prev) => ({ ...prev, [name]: e.target.value })),
  })

  const handleSteamSelect = (game: SteamSelection) => {
    setFields({ title: game.name, cover: game.coverUrl, platform: "PC (Steam)", genre: "" })
    setSteamGame(game)
    setShowSteam(false)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user) return
    const form = new FormData(e.currentTarget)
    const text = (name: string) => (form.get(name) as string | null) || ""

    setSaving(true)
    setError("")
    try {
      // El juego va al catálogo y luego se asocia al usuario
      const gameId = await addGame({
        titulo: fields.title,
        descripcion: text("description"),
        portada_url: fields.cover,
        plataforma: fields.platform,
        genero: fields.genre,
        steam_appid: steamGame?.appid ?? null,
      })
      await addUserGame({
        id_usuario: user.uid,
        id_juego: gameId,
        estado: status,
        horas_jugadas: steamGame?.hours ?? 0,
        progreso: 0,
        steam_appid: steamGame?.appid ?? null,
        fecha_inicio: text("startDate"),
        hora_inicio: text("startTime"),
        motivo_estado: text("reason") || null,
      })
      router.push("/games")
    } catch (err) {
      console.error("Error al guardar el juego", err)
      setError("No se pudo guardar el juego. Inténtalo de nuevo.")
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader title="Añadir juego" back={{ href: "/games", label: "Volver a mis juegos" }} />

      {userData?.steamId && (
        <section aria-label="Importar desde Steam" className="rounded-2xl border border-border bg-surface p-6">
          <Button variant="secondary" aria-expanded={showSteam} onClick={() => setShowSteam((open) => !open)}>
            <SteamIcon className="h-5 w-5" />
            {showSteam ? "Cerrar biblioteca" : "Importar desde Steam"}
          </Button>
          {showSteam && (
            <div className="mt-5">
              <SteamGameSelector steamId={userData.steamId} onSelectGame={handleSteamSelect} />
            </div>
          )}
        </section>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-border bg-surface p-6 md:p-8">
        <Field id="title" label="Título">
          <Input {...bind("title")} required placeholder="Ej. The Witcher 3" />
        </Field>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field id="status" label="Estado">
            <Select id="status" value={status} onChange={(e) => setStatus(e.target.value as Estado)}>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="platform" label="Plataforma">
            <Input {...bind("platform")} placeholder="Ej. PC, PS5, Switch" />
          </Field>
          {(status === "pausado" || status === "abandonado") && (
            <Field id="reason" label={`¿Por qué está ${status}?`} className="md:col-span-2">
              <Input id="reason" name="reason" />
            </Field>
          )}
        </div>

        {/* Campos opcionales plegados */}
        <details className="rounded-md border border-border p-4">
          <summary className="cursor-pointer text-sm font-semibold">Más detalles</summary>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field id="genre" label="Género">
              <Input {...bind("genre")} placeholder="Ej. RPG, Aventura" />
            </Field>
            <Field id="cover" label="URL de la portada">
              <Input {...bind("cover")} type="url" placeholder="https://" />
            </Field>
            <Field id="startDate" label="Fecha de inicio">
              <Input id="startDate" name="startDate" type="date" />
            </Field>
            <Field id="startTime" label="Hora de inicio">
              <Input id="startTime" name="startTime" type="time" />
            </Field>
            <Field id="description" label="Descripción o notas" className="md:col-span-2">
              <Textarea id="description" name="description" rows={4} />
            </Field>
          </div>
        </details>

        <FormError message={error} />

        <div className="flex justify-end gap-3 border-t border-border pt-5">
          <Link href="/games" className={buttonVariants({ variant: "ghost" })}>
            Cancelar
          </Link>
          <Button type="submit" disabled={saving}>
            {saving ? "Guardando" : "Guardar juego"}
          </Button>
        </div>
      </form>
    </div>
  )
}
