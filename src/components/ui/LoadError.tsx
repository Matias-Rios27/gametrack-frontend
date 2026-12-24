import { Button } from "@/components/ui/Button"
import { EmptyState } from "@/components/ui/EmptyState"

export function LoadError({ message }: { message: string }) {
  return (
    <div role="alert">
      <EmptyState message={message}>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Reintentar
        </Button>
      </EmptyState>
    </div>
  )
}
