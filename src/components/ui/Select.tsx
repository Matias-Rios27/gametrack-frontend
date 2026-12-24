import { cn } from "@/lib/utils"

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-md border border-border bg-surface-2 px-3 text-sm text-ink transition-colors",
        "hover:border-muted/60 focus-visible:border-primary disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}
