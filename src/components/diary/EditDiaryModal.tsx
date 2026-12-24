"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Field } from "@/components/ui/Field"
import { FormError } from "@/components/ui/FormError"
import { Input } from "@/components/ui/Input"
import { Modal } from "@/components/ui/Modal"
import { Textarea } from "@/components/ui/Textarea"
import { updateDiaryEntry, type DiarioEntry } from "@/lib/services/diary"

interface EditDiaryModalProps {
  entry: DiarioEntry
  onClose: () => void
  onSaved: (changes: { titulo: string; contenido: string }) => void
}

export default function EditDiaryModal({ entry, onClose, onSaved }: EditDiaryModalProps) {
  const [titulo, setTitulo] = useState(entry.titulo || "")
  const [contenido, setContenido] = useState(entry.contenido || "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!entry.id) return

    setSaving(true)
    setError("")
    try {
      await updateDiaryEntry(entry.id, contenido, titulo.trim())
      onSaved({ titulo: titulo.trim(), contenido })
    } catch (err) {
      console.error("Error al actualizar entrada de diario", err)
      setError("No se pudo guardar la entrada. Inténtalo de nuevo.")
      setSaving(false)
    }
  }

  return (
    <Modal title="Editar entrada" onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field id="entry-title" label="Título (opcional)">
          <Input id="entry-title" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </Field>
        <Field id="entry-content" label="Contenido">
          <Textarea id="entry-content" rows={6} required value={contenido} onChange={(e) => setContenido(e.target.value)} />
        </Field>
        <FormError message={error} />
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Guardando" : "Guardar cambios"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
