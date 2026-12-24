"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import { PenLine } from "lucide-react"
import { DiaryEntryCard } from "@/components/diary/DiaryEntryCard"
import EditDiaryModal from "@/components/diary/EditDiaryModal"
import { buttonVariants } from "@/components/ui/Button"
import { EmptyState } from "@/components/ui/EmptyState"
import { FormError } from "@/components/ui/FormError"
import { LoadError } from "@/components/ui/LoadError"
import { PageHeader } from "@/components/ui/PageHeader"
import { ListSkeleton } from "@/components/ui/PageSkeletons"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { deleteDiaryEntry, getAllUserDiaryEntries, type DiarioEntry } from "@/lib/services/diary"

export default function DiaryPage() {
  const { user } = useAuth()
  const uid = user?.uid
  const [editing, setEditing] = useState<DiarioEntry | null>(null)
  const [deleteError, setDeleteError] = useState("")

  const load = useCallback(() => getAllUserDiaryEntries(uid!), [uid])
  const { data: entries, failed, loading, setData } = useLoad(uid ? load : null)

  const handleDelete = async (entryId: string) => {
    if (!window.confirm("¿Eliminar esta entrada del diario?")) return
    setDeleteError("")
    try {
      await deleteDiaryEntry(entryId)
      setData((current) => current.filter((entry) => entry.id !== entryId))
    } catch (error) {
      console.error("Error al eliminar la entrada", error)
      setDeleteError("No se pudo eliminar la entrada.")
    }
  }

  const newLink = (
    <Link href="/diary/new" className={buttonVariants()}>
      <PenLine aria-hidden="true" className="h-4 w-4" />
      Nueva entrada
    </Link>
  )

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader title="Diario" description="Tus notas y recuerdos de cada partida." action={newLink} />
      <FormError message={deleteError} />

      {loading ? (
        <ListSkeleton label="Cargando tu diario" />
      ) : failed ? (
        <LoadError message="No se pudo cargar tu diario." />
      ) : !entries?.length ? (
        <EmptyState message="Aún no has escrito ninguna entrada." />
      ) : (
        <ul className="space-y-4">
          {entries.map((entry) => (
            <li key={entry.id}>
              <DiaryEntryCard
                entry={entry}
                gameTitle={entry.juegoTitulo}
                onEdit={() => setEditing(entry)}
                onDelete={() => entry.id && handleDelete(entry.id)}
              />
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <EditDiaryModal
          entry={editing}
          onClose={() => setEditing(null)}
          onSaved={(changes) => {
            setData((current) => current.map((entry) => (entry.id === editing.id ? { ...entry, ...changes } : entry)))
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
