"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button, buttonVariants } from "@/components/ui/Button"
import { Field } from "@/components/ui/Field"
import { FormError } from "@/components/ui/FormError"
import { Input } from "@/components/ui/Input"
import { PageHeader } from "@/components/ui/PageHeader"
import { Select } from "@/components/ui/Select"
import { useAuth } from "@/context/AuthContext"
import { addGame } from "@/lib/services/games"
import { addWishlistItem, type Prioridad } from "@/lib/services/wishlist"

export default function AddToWishlistPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user) return
    const form = new FormData(e.currentTarget)

    setSaving(true)
    setError("")
    try {
      const gameId = await addGame({ titulo: form.get("title") as string })
      await addWishlistItem({ id_usuario: user.uid, id_juego: gameId, prioridad: form.get("priority") as Prioridad })
      router.push("/wishlist")
    } catch (err) {
      console.error("Error al añadir a la wishlist", err)
      setError("No se pudo añadir el juego. Inténtalo de nuevo.")
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader title="Añadir a wishlist" back={{ href: "/wishlist", label: "Volver a la wishlist" }} />

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-border bg-surface p-6 md:p-8">
        <Field id="title" label="Juego">
          <Input id="title" name="title" required placeholder="Ej. Hollow Knight: Silksong" />
        </Field>
        <Field id="priority" label="Prioridad">
          <Select id="priority" name="priority" defaultValue="media">
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </Select>
        </Field>
        <FormError message={error} />
        <div className="flex justify-end gap-3 border-t border-border pt-5">
          <Link href="/wishlist" className={buttonVariants({ variant: "ghost" })}>
            Cancelar
          </Link>
          <Button type="submit" disabled={saving}>
            {saving ? "Guardando" : "Guardar en wishlist"}
          </Button>
        </div>
      </form>
    </div>
  )
}
