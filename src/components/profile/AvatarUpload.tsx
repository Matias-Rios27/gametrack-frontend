"use client"

import { useRef, useState } from "react"
import { Camera, User } from "lucide-react"
import { FormError } from "@/components/ui/FormError"
import { useAuth } from "@/context/AuthContext"

const MAX_BYTES = 2 * 1024 * 1024

export function AvatarUpload({ currentPhotoURL }: { currentPhotoURL?: string | null }) {
  const { updateAvatar } = useAuth()
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const photo = preview || currentPhotoURL

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_BYTES) {
      setError("La imagen es demasiado grande. Máximo 2 MB.")
      return
    }

    setError("")
    setUploading(true)
    try {
      setPreview(URL.createObjectURL(file))
      await updateAvatar(file)
    } catch (err) {
      console.error("Error al subir avatar", err)
      setPreview(null)
      setError("No se pudo subir la imagen.")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        aria-label={uploading ? "Subiendo foto de perfil" : "Cambiar foto de perfil"}
        className="group relative h-32 w-32 rounded-full"
      >
        <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-surface-2">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatar de Steam, Firebase o vista previa local
            <img src={photo} alt="" className={`h-full w-full object-cover ${uploading ? "animate-pulse opacity-50" : ""}`} />
          ) : (
            <User aria-hidden="true" className="h-14 w-14 text-muted" />
          )}
        </span>
        {/* Indicador siempre visible: sirve también en pantallas táctiles */}
        <span className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-ink group-hover:brightness-110">
          <Camera aria-hidden="true" className="h-5 w-5" />
        </span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
      <FormError message={error} />
    </div>
  )
}
