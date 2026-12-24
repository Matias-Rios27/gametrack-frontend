"use client"

import { useMemo, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/Button"
import { GameCover } from "@/components/ui/GameCover"
import { LoadError } from "@/components/ui/LoadError"
import { CoverGridSkeleton } from "@/components/ui/PageSkeletons"
import { SectionHeader } from "@/components/ui/SectionHeader"
import { useLoad } from "@/hooks/useLoad"
import { steamStoreUrl } from "@/lib/steam"

interface SteamWish {
  appid: number
  name: string
  capsule: string | null
  release_string: string | null
  subs: { price: number; discount_pct: number }[]
}

type Currency = "USD" | "CLP"

// Tipo de cambio fijo de referencia
const CLP_PER_USD = 980
const PAGE_SIZE = 12

const formatPrice = (cents: number, currency: Currency) =>
  currency === "USD" ? `US$ ${(cents / 100).toFixed(2)}` : `CLP$ ${Math.round((cents / 100) * CLP_PER_USD).toLocaleString("es-CL")}`

export function SteamWishlist({ steamId }: { steamId: string }) {
  const [currency, setCurrency] = useState<Currency>("USD")
  const [shown, setShown] = useState(PAGE_SIZE)

  const load = useMemo(
    () => async () => {
      const res = await fetch(`/api/steam/wishlist?steamid=${steamId}`)
      if (!res.ok) throw new Error("No se pudo obtener la wishlist de Steam")
      const data: Record<string, Omit<SteamWish, "appid">> = await res.json()
      return Object.entries(data).map(([appid, item]) => ({ ...item, appid: Number(appid) }))
    },
    [steamId]
  )
  const { data: items, failed, loading } = useLoad(load)

  if (!loading && !failed && !items?.length) return null

  return (
    <section aria-labelledby="steam-wishlist-title" className="mt-4">
      <SectionHeader id="steam-wishlist-title" title="Wishlist de Steam" />

      {loading ? (
        <CoverGridSkeleton label="Cargando tu wishlist de Steam" />
      ) : failed ? (
        <LoadError message="No se pudo cargar tu wishlist de Steam." />
      ) : (
        <>
          <div role="group" aria-label="Moneda" className="mb-4 inline-flex rounded-md border border-border p-0.5">
            {(["USD", "CLP"] as const).map((option) => (
              <Button
                key={option}
                size="sm"
                variant={currency === option ? "primary" : "ghost"}
                aria-pressed={currency === option}
                onClick={() => setCurrency(option)}
              >
                {option}
              </Button>
            ))}
          </div>

          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items!.slice(0, shown).map((item) => {
              const offer = item.subs[0]
              return (
                <li key={item.appid} className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface">
                  <GameCover src={item.capsule} title={item.name} decorative className="aspect-video rounded-none" />
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <h3 className="truncate font-semibold">{item.name}</h3>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-muted">{item.release_string || "Sin fecha"}</span>
                      {offer && (
                        <span className="font-semibold">
                          {offer.discount_pct > 0 && <span className="mr-2 text-success">-{offer.discount_pct}%</span>}
                          {formatPrice(offer.price, currency)}
                        </span>
                      )}
                    </div>
                    <a
                      href={steamStoreUrl(item.appid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Ver ${item.name} en Steam (se abre en otra pestaña)`}
                      className={buttonVariants({ variant: "outline", size: "sm", className: "mt-auto" })}
                    >
                      Ver en Steam
                    </a>
                  </div>
                </li>
              )
            })}
          </ul>

          {items!.length > shown && (
            <Button variant="secondary" className="mx-auto mt-6 flex" onClick={() => setShown((count) => count + PAGE_SIZE)}>
              Mostrar más
            </Button>
          )}
        </>
      )}
    </section>
  )
}
