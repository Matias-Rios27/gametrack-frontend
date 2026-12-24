"use client"

import { useState } from "react"
import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/Button"
import { Field } from "@/components/ui/Field"
import { FormError } from "@/components/ui/FormError"
import { Input } from "@/components/ui/Input"
import { PageHeader } from "@/components/ui/PageHeader"
import { useAuth } from "@/context/AuthContext"
import { updateUserProfile } from "@/lib/services/users"

export default function EditProfilePage() {
  const { user, userData } = useAuth()
  const [typed, setTyped] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  // Mientras no se escriba, se muestra el nombre guardado
  const name: string = typed ?? userData?.name ?? user?.displayName ?? ""

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setSaving(true)
    setError("")
    try {
      await updateUserProfile(user.uid, { name })
      // Carga completa: la sesión vuelve a leer el nombre guardado
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/profile")
    } catch (err) {
      console.error("Error al actualizar perfil", err)
      setError("No se pudo actualizar el perfil.")
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader title="Editar perfil" back={{ href: "/profile", label: "Volver al perfil" }} />

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-border bg-surface p-6 md:p-8">
        <Field id="name" label="Nombre de usuario">
          <Input id="name" required autoComplete="nickname" value={name} onChange={(e) => setTyped(e.target.value)} />
        </Field>
        {user?.email && (
          <Field id="email" label="Correo (no se puede cambiar)">
            <Input id="email" type="email" value={user.email} disabled />
          </Field>
        )}
        <FormError message={error} />
        <div className="flex justify-end gap-3 border-t border-border pt-5">
          <Link href="/profile" className={buttonVariants({ variant: "ghost" })}>
            Cancelar
          </Link>
          <Button type="submit" disabled={saving}>
            {saving ? "Guardando" : "Guardar cambios"}
          </Button>
        </div>
      </form>
    </div>
  )
}
