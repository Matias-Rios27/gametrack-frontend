import { BookText, Gamepad2, Heart } from "lucide-react"
import { EmptyState } from "@/components/ui/EmptyState"
import { SectionHeader } from "@/components/ui/SectionHeader"
import { formatDate } from "@/lib/dates"

export interface Activity {
  id: string
  type: "game" | "wishlist" | "diary"
  name: string
  date: string
  content?: string
}

const TYPES = {
  game: { title: "Juego añadido", icon: Gamepad2 },
  wishlist: { title: "Añadido a la wishlist", icon: Heart },
  diary: { title: "Entrada en el diario", icon: BookText },
}

export function RecentActivity({ items }: { items: Activity[] }) {
  return (
    <section aria-labelledby="activity-title">
      <SectionHeader id="activity-title" title="Actividad reciente" />
      {items.length === 0 ? (
        <EmptyState message="Aún no hay actividad registrada." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {items.map((activity) => {
            const { title, icon: Icon } = TYPES[activity.type]
            return (
              <li key={activity.id} className="flex items-start gap-4 p-4 md:px-6">
                <Icon aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-primary-text" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{activity.name}</p>
                  <p className="text-xs uppercase tracking-wider text-muted">{title}</p>
                  {activity.content && <p className="mt-2 line-clamp-2 text-sm text-muted">{activity.content}</p>}
                </div>
                <span className="shrink-0 text-xs text-muted">{formatDate(activity.date)}</span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
