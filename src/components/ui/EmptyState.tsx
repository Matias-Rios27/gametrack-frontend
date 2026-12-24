// Estado sin contenido, con su acción siguiente
export function EmptyState({ message, children }: { message: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
      <p className="text-muted">{message}</p>
      {children && <div className="mt-4 flex justify-center">{children}</div>}
    </div>
  )
}
