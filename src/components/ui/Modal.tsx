"use client"

import { useId, useLayoutEffect, useRef } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/Button"

interface ModalProps {
  title: string
  onClose: () => void
  // Mientras se guarda no se puede cerrar
  busy?: boolean
  children: React.ReactNode
}

// Diálogo nativo: atrapa el foco, cierra con Escape y devuelve el foco al salir
export function Modal({ title, onClose, busy = false, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !busy) onClose()
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-ink backdrop:bg-black/70 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
        <h2 id={titleId} className="display-title text-2xl">
          {title}
        </h2>
        <Button variant="ghost" size="icon" onClick={onClose} disabled={busy} aria-label="Cerrar">
          <X aria-hidden="true" className="h-5 w-5" />
        </Button>
      </div>
      <div className="min-h-0 overflow-y-auto p-6">{children}</div>
    </dialog>
  )
}
