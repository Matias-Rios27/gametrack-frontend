"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface CoverRailProps {
  label: string
  // Lista ordenada cuando la posición importa
  ordered?: boolean
  listClassName?: string
  // Se llama al acercarse al final, para cargar más
  onNearEnd?: () => void
  children: React.ReactNode
}

// Fila horizontal de portadas con scroll-snap y flechas en escritorio
export function CoverRail({ label, ordered = false, listClassName, onNearEnd, children }: CoverRailProps) {
  const scrollerRef = useRef<HTMLUListElement>(null)
  const List = (ordered ? "ol" : "ul") as "ul"

  const [more, setMore] = useState({ left: false, right: false })

  const measure = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    const left = el.scrollLeft > 1
    const right = el.scrollWidth - el.scrollLeft - el.clientWidth > 1
    setMore((current) => (current.left === left && current.right === right ? current : { left, right }))
  }, [])

  // Se mide de nuevo cuando cambia el ancho de la fila o de sus elementos
  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    for (const child of el.children) observer.observe(child)
    return () => observer.disconnect()
  })

  const scroll = (direction: 1 | -1) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" })
  }

  // La flecha solo se ve hacia donde queda algo; sigue en el DOM para no perder el foco
  const arrowClass = (active: boolean) =>
    cn(
      "absolute top-[38%] z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md border border-border bg-bg/90 text-ink transition-colors hover:border-primary hover:text-primary-text md:flex",
      !active && "pointer-events-none opacity-0 focus-visible:opacity-50"
    )

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label={`Desplazar ${label} a la izquierda`}
        aria-disabled={!more.left}
        tabIndex={more.left ? undefined : -1}
        className={cn(arrowClass(more.left), "-left-4")}
      >
        <ChevronLeft aria-hidden="true" className="h-5 w-5" />
      </button>
      <List
        ref={scrollerRef}
        aria-label={label}
        onScroll={(e) => {
          measure()
          const el = e.currentTarget
          if (el.scrollWidth - el.scrollLeft - el.clientWidth < 400) onNearEnd?.()
        }}
        className={cn(
          "relative flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]",
          listClassName
        )}
      >
        {children}
      </List>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label={`Desplazar ${label} a la derecha`}
        aria-disabled={!more.right}
        tabIndex={more.right ? undefined : -1}
        className={cn(arrowClass(more.right), "-right-4")}
      >
        <ChevronRight aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  )
}
