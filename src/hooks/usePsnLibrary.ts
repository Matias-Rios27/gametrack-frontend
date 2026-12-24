"use client"

import { useMemo } from "react"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { authFetch } from "@/lib/auth-fetch"
import { fromPsn, type LibraryGame, type PsnTitle } from "@/lib/library"

const EMPTY: LibraryGame[] = []
// Una sola petición por cuenta mientras la página esté abierta
const cache = new Map<string, Promise<LibraryGame[]>>()

function fetchPsnLibrary(accountId: string) {
  let request = cache.get(accountId)
  if (!request) {
    request = authFetch<{ games: PsnTitle[] }>("/api/psn/games").then(({ games }) => games.map(fromPsn))
    request.catch(() => cache.delete(accountId))
    cache.set(accountId, request)
  }
  return request
}

export function usePsnLibrary() {
  const { userData } = useAuth()
  const accountId: string | undefined = userData?.psnAccountId ?? undefined
  const load = useMemo(() => (accountId ? () => fetchPsnLibrary(accountId) : null), [accountId])
  const { data, failed, loading } = useLoad(load)

  return { linked: Boolean(accountId), games: data ?? EMPTY, loading, failed }
}
