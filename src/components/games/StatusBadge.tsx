import { Badge } from "@/components/ui/Badge"
import type { Estado } from "@/lib/services/games"

export const STATUS_LABELS: Record<Estado, string> = {
  jugando: "Jugando",
  pausado: "Pausado",
  completado: "Completado",
  abandonado: "Abandonado",
  pendiente: "Por jugar",
}

const VARIANTS = { jugando: "success", pausado: "warning", completado: "info", abandonado: "danger", pendiente: "outline" } as const

export function StatusBadge({ estado, className }: { estado: Estado; className?: string }) {
  return (
    <Badge variant={VARIANTS[estado]} className={className}>
      {STATUS_LABELS[estado]}
    </Badge>
  )
}
