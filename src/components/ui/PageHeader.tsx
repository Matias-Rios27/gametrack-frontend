import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { buttonVariants } from "@/components/ui/Button"

interface PageHeaderProps {
  title: string
  description?: string
  back?: { href: string; label: string }
  action?: React.ReactNode
}

// Encabezado común de las vistas internas
export function PageHeader({ title, description, back, action }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {back && (
          <Link href={back.href} aria-label={back.label} className={buttonVariants({ variant: "ghost", size: "icon" })}>
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </Link>
        )}
        <div>
          <h1 className="display-title text-4xl md:text-5xl">{title}</h1>
          {description && <p className="mt-2 text-muted">{description}</p>}
        </div>
      </div>
      {action}
    </header>
  )
}
