"use client"

import { useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LogOut, Settings } from "lucide-react"
import { AvatarUpload } from "@/components/profile/AvatarUpload"
import { PsnLinkSection } from "@/components/profile/PsnLinkSection"
import { RecentActivity, type Activity } from "@/components/profile/RecentActivity"
import { SteamLinkSection } from "@/components/profile/SteamLinkSection"
import { Button, buttonVariants } from "@/components/ui/Button"
import { LoadError } from "@/components/ui/LoadError"
import { ProfileSkeleton } from "@/components/ui/PageSkeletons"
import { useAuth } from "@/context/AuthContext"
import { useLoad } from "@/hooks/useLoad"
import { parseDate } from "@/lib/dates"
import { getAllUserDiaryEntries } from "@/lib/services/diary"
import { getUserGames } from "@/lib/services/games"
import { getUserWishlist } from "@/lib/services/wishlist"

async function loadSummary(uid: string) {
  const gamesRequest = getUserGames(uid)
  const [games, wishlist, diary] = await Promise.all([
    gamesRequest,
    getUserWishlist(uid),
    gamesRequest.then((list) => getAllUserDiaryEntries(uid, list)),
  ])

  const activities: Activity[] = [
    ...games.map((g) => ({
      id: `game-${g.id}`,
      type: "game" as const,
      name: g.juego?.titulo || "Juego sin título",
      date: g.createdAt || g.fecha_inicio || g.updatedAt || "",
    })),
    ...wishlist.map((w) => ({
      id: `wish-${w.id}`,
      type: "wishlist" as const,
      name: w.juego?.titulo || "Juego sin título",
      date: w.createdAt || "",
    })),
    ...diary.map((d) => ({
      id: `diary-${d.id}`,
      type: "diary" as const,
      name: d.juegoTitulo || "Juego",
      content: d.contenido,
      date: d.fecha,
    })),
  ]

  return {
    counts: [
      ["Juegos", games.length],
      ["En wishlist", wishlist.length],
      ["Entradas de diario", diary.length],
    ] as const,
    activities: activities
      .filter((activity) => activity.date)
      .sort((a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime())
      .slice(0, 10),
  }
}

export default function ProfilePage() {
  const { user, userData, logout } = useAuth()
  const router = useRouter()
  const uid = user?.uid

  const load = useCallback(() => loadSummary(uid!), [uid])
  const { data, failed, loading } = useLoad(uid ? load : null)

  if (loading) return <ProfileSkeleton />
  if (failed || !data) return <LoadError message="No se pudo cargar tu perfil." />

  const since = userData?.fecha_creacion
    ? new Date(userData.fecha_creacion).toLocaleDateString("es-CL", { month: "long", year: "numeric" })
    : null

  const handleLogout = async () => {
    await logout()
    router.push("/login")
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      <header className="flex flex-col items-center gap-6 rounded-2xl border border-border bg-surface p-8 md:flex-row">
        <AvatarUpload currentPhotoURL={userData?.photoURL || userData?.steamAvatar || user?.photoURL} />
        <div className="min-w-0 flex-1 text-center md:text-left">
          <h1 className="display-title text-4xl">{userData?.name || user?.displayName || "Jugador"}</h1>
          {user?.email && <p className="mt-2 break-all text-muted">{user.email}</p>}
          {since && <p className="mt-1 text-sm text-muted">Miembro desde {since}</p>}
        </div>
        <div className="flex flex-col gap-3">
          <Link href="/profile/edit" className={buttonVariants()}>
            <Settings aria-hidden="true" className="h-4 w-4" />
            Editar perfil
          </Link>
          <Button variant="ghost" onClick={handleLogout}>
            <LogOut aria-hidden="true" className="h-4 w-4" />
            Cerrar sesión
          </Button>
        </div>
      </header>

      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3">
        {data.counts.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse bg-surface p-6">
            <dt className="mt-2 text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
            <dd className="display-title text-4xl">{value}</dd>
          </div>
        ))}
      </dl>

      <RecentActivity items={data.activities} />
      <SteamLinkSection />
      <PsnLinkSection />
    </div>
  )
}
