"use client"

import { Suspense, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/Button"
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton"
import { SteamIcon } from "@/components/ui/SteamIcon"
import { useAuth } from "@/context/AuthContext"

// Resultado que devuelve el retorno de Steam en la URL
const STATUS_MESSAGES: Record<string, { text: string; failed: boolean }> = {
  linked: { text: "Tu cuenta de Steam quedó vinculada.", failed: false },
  in_use: { text: "Esa cuenta de Steam ya está vinculada a otro usuario de GameTrack.", failed: true },
  error: { text: "No se pudo vincular con Steam. Inténtalo de nuevo.", failed: true },
}

function SteamLinkContent() {
  const { user, userData } = useAuth()
  const status = useSearchParams().get("steam")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const message = error ? { text: error, failed: true } : status ? STATUS_MESSAGES[status] : undefined
  const linked = Boolean(userData?.steamId)

  // Llama a la ruta de vinculación identificandose con el token de Firebase
  const callLinkApi = async (method: "POST" | "DELETE") => {
    if (!user) throw new Error("Debes iniciar sesión")
    const res = await fetch("/api/auth/steam/link", {
      method,
      headers: { Authorization: `Bearer ${await user.getIdToken()}` },
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    return data
  }

  const run = async (action: () => Promise<void>) => {
    setError("")
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar la acción")
      setBusy(false)
    }
  }

  const handleLink = () =>
    run(async () => {
      const { url } = await callLinkApi("POST")
      window.location.assign(url)
    })

  const handleUnlink = () =>
    run(async () => {
      await callLinkApi("DELETE")
      // Recarga sin el resultado anterior en la URL
      window.location.replace("/profile")
    })

  return (
    <section aria-labelledby="steam-title" className="mt-8 rounded-2xl border border-border bg-surface p-8">
      <h2 id="steam-title" className="mb-6 text-2xl font-bold">
        Conexión con Steam
      </h2>

      {message && (
        <p
          role={message.failed ? "alert" : "status"}
          className={`mb-4 rounded-md border p-3 text-sm ${
            message.failed ? "border-danger/40 bg-danger/10 text-danger" : "border-success/40 bg-success/10 text-success"
          }`}
        >
          {message.text}
        </p>
      )}

      {linked ? (
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            {userData?.steamAvatar ? (
              <img src={userData.steamAvatar} alt="" className="h-12 w-12 rounded-full border border-border" />
            ) : (
              <SteamIcon className="h-10 w-10" />
            )}
            <div>
              <p className="font-semibold">{userData?.steamName || "Cuenta de Steam"}</p>
              <p className="text-xs text-muted">Cuenta vinculada</p>
            </div>
          </div>
          <Button variant="danger" onClick={handleUnlink} disabled={busy}>
            {busy ? "Desvinculando" : "Desvincular cuenta"}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-4">
          <p className="max-w-md text-sm text-muted">
            Inicia sesión en la página oficial de Steam para importar tus juegos y tus horas.
          </p>
          <Button variant="outline" onClick={handleLink} disabled={busy}>
            <SteamIcon className="h-5 w-5" />
            {busy ? "Abriendo Steam" : "Vincular con Steam"}
          </Button>
        </div>
      )}
    </section>
  )
}

export function SteamLinkSection() {
  return (
    <Suspense
      fallback={
        <LoadingRegion label="Cargando la conexión con Steam" className="mt-8">
          <Skeleton className="h-40 w-full rounded-2xl" />
        </LoadingRegion>
      }
    >
      <SteamLinkContent />
    </Suspense>
  )
}
