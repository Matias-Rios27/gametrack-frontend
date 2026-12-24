"use client"

import { useEffect, useState } from "react"
import { Heart } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { useAuth } from "@/context/AuthContext"
import { addWishlistItem, getUserWishlist, removeFromWishlist } from "@/lib/services/wishlist"

// Agrega o quita el juego de la wishlist del usuario
export default function AddToWishlistButton({ gameId }: { gameId: string }) {
  const { user } = useAuth()
  const [itemId, setItemId] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!user) return
    let cancelled = false

    getUserWishlist(user.uid)
      .then((list) => {
        if (cancelled) return
        setItemId(list.find((item) => item.id_juego === gameId)?.id ?? null)
        setBusy(false)
      })
      .catch((error) => {
        console.error("Error al consultar la wishlist", error)
        if (!cancelled) setBusy(false)
      })

    return () => {
      cancelled = true
    }
  }, [user, gameId])

  const toggle = async () => {
    if (!user) return
    setBusy(true)
    setFailed(false)
    try {
      if (itemId) {
        await removeFromWishlist(itemId)
        setItemId(null)
      } else {
        setItemId(await addWishlistItem({ id_usuario: user.uid, id_juego: gameId, prioridad: "media" }))
      }
    } catch (error) {
      console.error("Error al actualizar la wishlist", error)
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const label = itemId ? "Quitar de wishlist" : "Añadir a wishlist"

  return (
    <div className="flex items-center gap-3">
      {failed && (
        <p role="alert" className="text-xs text-danger">
          No se pudo actualizar la wishlist
        </p>
      )}
      <Button variant="secondary" onClick={toggle} disabled={busy} aria-label={label}>
        <Heart aria-hidden="true" className={`h-4 w-4 ${itemId ? "fill-primary text-primary-text" : ""}`} />
        <span className="hidden sm:inline">{label}</span>
      </Button>
    </div>
  )
}
