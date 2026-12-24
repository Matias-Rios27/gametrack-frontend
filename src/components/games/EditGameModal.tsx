"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { STATUS_LABELS } from "@/components/games/StatusBadge"
import { Button } from "@/components/ui/Button"
import { Field } from "@/components/ui/Field"
import { FormError } from "@/components/ui/FormError"
import { Input } from "@/components/ui/Input"
import { Modal } from "@/components/ui/Modal"
import { Select } from "@/components/ui/Select"
import { Textarea } from "@/components/ui/Textarea"
import { deleteUserGame, updateGameAndUserGame, type Estado, type UsuarioJuego } from "@/lib/services/games"

interface EditGameModalProps {
  game: UsuarioJuego
  onClose: () => void
  onSaved: () => void
}

export default function EditGameModal({ game, onClose, onSaved }: EditGameModalProps) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [form, setForm] = useState({
    titulo: game.juego?.titulo || "",
    portada_url: game.juego?.portada_url || "",
    plataforma: game.juego?.plataforma || "",
    genero: game.juego?.genero || "",
    descripcion: game.juego?.descripcion || "",
    estado: game.estado || "jugando",
    progreso: game.progreso || 0,
    horas_jugadas: game.horas_jugadas || 0,
    fecha_inicio: game.fecha_inicio || "",
    hora_inicio: game.hora_inicio || "",
    motivo_estado: game.motivo_estado || "",
    saga_nombre: game.saga_nombre || "",
    saga_orden: game.saga_orden ?? ("" as number | ""),
  })

  const set = (field: keyof typeof form, value: string | number) => setForm((prev) => ({ ...prev, [field]: value }))
  const stopped = form.estado === "pausado" || form.estado === "abandonado"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!game.id || !game.id_juego) return

    const { titulo, portada_url, plataforma, genero, descripcion, saga_nombre, saga_orden, ...tracking } = form
    const sagaName = saga_nombre.trim()
    const sagaOrder = Number(saga_orden) || null
    // Solo se guarda lo corregido; con otro nombre la saga pasa a ser manual
    const saga =
      sagaName !== (game.saga_nombre ?? "")
        ? { saga_id: null, saga_nombre: sagaName || null, saga_orden: sagaOrder, saga_total: null }
        : sagaOrder !== (game.saga_orden ?? null)
          ? { saga_orden: sagaOrder }
          : {}
    setBusy(true)
    setError("")
    try {
      await updateGameAndUserGame(game.id, game.id_juego, { ...tracking, ...saga }, {
        titulo,
        portada_url,
        plataforma,
        genero,
        descripcion,
      })
      onSaved()
    } catch (err) {
      console.error("Error al actualizar juego", err)
      setError("No se pudieron guardar los cambios. Inténtalo de nuevo.")
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!game.id) return
    if (!window.confirm(`¿Eliminar ${game.juego?.titulo || "este juego"} y sus entradas del diario? No se puede deshacer.`)) return

    setBusy(true)
    setError("")
    try {
      await deleteUserGame(game.id)
      router.replace("/games")
    } catch (err) {
      console.error("Error al eliminar el juego", err)
      setError("No se pudo eliminar el juego. Inténtalo de nuevo.")
      setBusy(false)
    }
  }

  return (
    <Modal title="Editar juego" onClose={onClose} busy={busy}>
      <form onSubmit={handleSubmit} className="space-y-8">
        <fieldset className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <legend className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted">Seguimiento</legend>
          <Field id="edit-estado" label="Estado">
            <Select id="edit-estado" value={form.estado} onChange={(e) => set("estado", e.target.value as Estado)}>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="edit-progreso" label="Progreso (%)">
            <Input id="edit-progreso" type="number" min={0} max={100} value={form.progreso} onChange={(e) => set("progreso", Number(e.target.value))} />
          </Field>
          <Field id="edit-horas" label="Horas jugadas">
            <Input id="edit-horas" type="number" min={0} value={form.horas_jugadas} onChange={(e) => set("horas_jugadas", Number(e.target.value))} />
          </Field>
          <Field id="edit-fecha" label="Fecha de inicio">
            <Input id="edit-fecha" type="date" value={form.fecha_inicio} onChange={(e) => set("fecha_inicio", e.target.value)} />
          </Field>
          <Field id="edit-hora" label="Hora de inicio">
            <Input id="edit-hora" type="time" value={form.hora_inicio} onChange={(e) => set("hora_inicio", e.target.value)} />
          </Field>
          {stopped && (
            <Field id="edit-motivo" label={`¿Por qué está ${form.estado}?`} className="md:col-span-2">
              <Textarea id="edit-motivo" rows={2} value={form.motivo_estado} onChange={(e) => set("motivo_estado", e.target.value)} />
            </Field>
          )}
        </fieldset>

        <details className="rounded-md border border-border p-4">
          <summary className="cursor-pointer text-sm font-semibold">Saga</summary>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1fr_8rem]">
            <Field id="edit-saga" label="Nombre de la saga">
              <Input id="edit-saga" value={form.saga_nombre} onChange={(e) => set("saga_nombre", e.target.value)} />
            </Field>
            <Field id="edit-saga-orden" label="Número">
              <Input id="edit-saga-orden" type="number" min={1} value={form.saga_orden} onChange={(e) => set("saga_orden", e.target.value)} />
            </Field>
          </div>
        </details>

        {/* Datos del juego plegados: se editan poco */}
        <details className="rounded-md border border-border p-4">
          <summary className="cursor-pointer text-sm font-semibold">Información del juego</summary>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field id="edit-titulo" label="Título">
              <Input id="edit-titulo" required value={form.titulo} onChange={(e) => set("titulo", e.target.value)} />
            </Field>
            <Field id="edit-portada" label="URL de la portada">
              <Input id="edit-portada" type="url" value={form.portada_url} onChange={(e) => set("portada_url", e.target.value)} />
            </Field>
            <Field id="edit-plataforma" label="Plataforma">
              <Input id="edit-plataforma" value={form.plataforma} onChange={(e) => set("plataforma", e.target.value)} />
            </Field>
            <Field id="edit-genero" label="Género">
              <Input id="edit-genero" value={form.genero} onChange={(e) => set("genero", e.target.value)} />
            </Field>
            <Field id="edit-descripcion" label="Descripción o notas" className="md:col-span-2">
              <Textarea id="edit-descripcion" rows={3} value={form.descripcion} onChange={(e) => set("descripcion", e.target.value)} />
            </Field>
          </div>
        </details>

        <FormError message={error} />

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <Button variant="danger" onClick={handleDelete} disabled={busy} className="mr-auto">
            Eliminar juego
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Guardando" : "Guardar cambios"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
