"use client"

import { useState } from "react"
import { Gamepad2 } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Field } from "@/components/ui/Field"
import { FormError } from "@/components/ui/FormError"
import { Input } from "@/components/ui/Input"
import { useAuth } from "@/context/AuthContext"
import { authFetch } from "@/lib/auth-fetch"

export function PsnLinkSection() {
  const { userData } = useAuth()
  const [psnId, setPsnId] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  // Al terminar se recarga para leer los datos nuevos de la cuenta
  const run = async (action: () => Promise<unknown>) => {
    setError("")
    setBusy(true)
    try {
      await action()
      window.location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar la acción")
      setBusy(false)
    }
  }

  const handleLink = (e: React.FormEvent) => {
    e.preventDefault()
    run(() =>
      authFetch("/api/psn/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ psnId: psnId.trim() }),
      })
    )
  }

  return (
    <section aria-labelledby="psn-title" className="rounded-2xl border border-border bg-surface p-8">
      <h2 id="psn-title" className="mb-6 text-2xl font-bold">
        Conexión con PlayStation
      </h2>

      {userData?.psnId ? (
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            {userData.psnAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- avatar de PlayStation
              <img src={userData.psnAvatar} alt="" className="h-12 w-12 rounded-full border border-border" />
            ) : (
              <Gamepad2 aria-hidden="true" className="h-10 w-10 text-primary-text" />
            )}
            <div>
              <p className="font-semibold">{userData.psnId}</p>
              <p className="text-xs text-muted">Cuenta vinculada</p>
            </div>
          </div>
          <Button variant="danger" disabled={busy} onClick={() => run(() => authFetch("/api/psn/link", { method: "DELETE" }))}>
            {busy ? "Desvinculando" : "Desvincular cuenta"}
          </Button>
          <FormError message={error} />
        </div>
      ) : (
        <form onSubmit={handleLink} className="flex max-w-md flex-col gap-4">
          <p id="psn-help" className="text-sm text-muted">
            Escribe tu PSN ID y deja tus juegos visibles en la privacidad de PlayStation. No te pedimos la contraseña.
          </p>
          <Field id="psn-id" label="PSN ID">
            <Input
              id="psn-id"
              required
              autoComplete="off"
              maxLength={16}
              aria-describedby="psn-help"
              value={psnId}
              onChange={(e) => setPsnId(e.target.value)}
            />
          </Field>
          <FormError message={error} />
          <Button type="submit" variant="outline" disabled={busy} className="self-start">
            <Gamepad2 aria-hidden="true" className="h-4 w-4" />
            {busy ? "Buscando" : "Vincular PlayStation"}
          </Button>
        </form>
      )}
    </section>
  )
}
