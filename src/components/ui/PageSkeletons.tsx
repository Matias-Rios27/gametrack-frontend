import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton"

// Grilla de portadas
export function CoverGridSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label} className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[2/3] w-full rounded-lg" />
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </LoadingRegion>
  )
}

// Filas de lista
export function ListSkeleton({ label, rows = 4 }: { label: string; rows?: number }) {
  return (
    <LoadingRegion label={label} className="flex flex-col gap-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4">
          <Skeleton className="h-16 w-12" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  )
}

export function GameDetailSkeleton() {
  return (
    <LoadingRegion label="Cargando el juego" className="grid grid-cols-1 gap-8 md:grid-cols-3">
      <div className="space-y-4">
        <Skeleton className="aspect-[3/4] w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
      <div className="space-y-4 md:col-span-2">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    </LoadingRegion>
  )
}

export function ProfileSkeleton() {
  return (
    <LoadingRegion label="Cargando tu perfil" className="mx-auto flex max-w-4xl flex-col gap-8">
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </LoadingRegion>
  )
}
