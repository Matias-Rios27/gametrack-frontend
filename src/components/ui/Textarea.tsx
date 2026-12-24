import { cn } from "@/lib/utils"

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full resize-y rounded-md border border-border bg-surface-2 px-3 py-2.5 text-sm text-ink transition-colors",
        "placeholder:text-muted hover:border-muted/60 focus-visible:border-primary",
        className
      )}
      {...props}
    />
  )
}
