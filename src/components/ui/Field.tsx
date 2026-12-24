import { cn } from "@/lib/utils"

interface FieldProps {
  id: string
  label: string
  className?: string
  children: React.ReactNode
}

// Etiqueta asociada a su control
export function Field({ id, label, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  )
}
