"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import { Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/Badge"
import { Button, buttonVariants } from "@/components/ui/Button"
import { EmptyState } from "@/components/ui/EmptyState"
import { FormError } from "@/components/ui/FormError"
import { GameCover } from "@/components/ui/GameCover"
import { LoadError } from "@/components/ui/LoadError"
import { PageHeader } from "@/components/ui/PageHeader"
import { ListSkeleton } from "@/components/ui/PageSkeletons"
import { SteamWishlist } from "@/components/wishlist/SteamWishlist"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { getUserWishlist, moveToLibrary, removeFromWishlist, type WishlistItem } from "@/lib/services/wishlist"
import { steamCoverUrl } from "@/lib/steam"

const PRIORITY = { alta: "default", media: "warning", baja: "info" } as const

export default function WishlistPage() {
  const { user, userData } = useAuth()
  const uid = user?.uid
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState("")

  const load = useCallback(() => getUserWishlist(uid!), [uid])
  const { data: items, failed, loading, setData } = useLoad(uid ? load : null)

  // Ambas acciones confirman, ejecutan y sacan el juego de la lista
  const removeAfter = async (item: WishlistItem, question: string, action: () => Promise<void>, errorText: string) => {
    if (!item.id || !window.confirm(question)) return
    setActionError("")
    setBusyId(item.id)
    try {
      await action()
      setData((current) => current.filter((other) => other.id !== item.id))
    } catch (error) {
      console.error(errorText, error)
      setActionError(errorText)
    } finally {
      setBusyId(null)
    }
  }

  const addLink = (
    <Link href="/wishlist/new" className={buttonVariants()}>
      <Plus aria-hidden="true" className="h-4 w-4" />
      Añadir a wishlist
    </Link>
  )

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Wishlist" description="Los juegos que quieres jugar." action={addLink} />
      <FormError message={actionError} />

      {loading ? (
        <ListSkeleton label="Cargando tu wishlist" />
      ) : failed ? (
        <LoadError message="No se pudo cargar tu wishlist." />
      ) : !items?.length ? (
        <EmptyState message="Tu wishlist está vacía." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {items.map((item) => {
            const title = item.juego?.titulo || "Juego sin título"
            const appid = item.juego?.steam_appid
            const cover = item.juego?.portada_url || (appid ? steamCoverUrl(appid) : null)

            return (
              <li key={item.id} className="flex flex-wrap items-center gap-4 p-4 md:px-6">
                <GameCover src={cover} title={title} decorative className="h-16 w-12 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold">{title}</h2>
                  <Badge variant={PRIORITY[item.prioridad]} className="mt-1">
                    Prioridad {item.prioridad}
                  </Badge>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busyId === item.id}
                  onClick={() =>
                    removeAfter(
                      item,
                      `¿Pasar ${title} a Mis juegos como pausado?`,
                      () => moveToLibrary(uid!, item),
                      `No se pudo pasar ${title} a Mis juegos.`
                    )
                  }
                >
                  Comprado
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={busyId === item.id}
                  aria-label={`Quitar ${title} de la wishlist`}
                  className="hover:text-danger"
                  onClick={() =>
                    removeAfter(
                      item,
                      `¿Quitar ${title} de tu wishlist?`,
                      () => removeFromWishlist(item.id!),
                      `No se pudo quitar ${title} de tu wishlist.`
                    )
                  }
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      {userData?.steamId && <SteamWishlist steamId={userData.steamId} />}
    </div>
  )
}
