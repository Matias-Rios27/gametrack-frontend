import { NextResponse } from "next/server"
import { fail, readSession, requireAdmin } from "@/lib/api-auth"
import { fetchPsnGames, findPsnAccount, PSN_ID, PsnError, psnReady } from "@/lib/psn"

const saveAccount = (uid: string, data: { psnId: string | null; psnAccountId: string | null; psnAvatar: string | null }) =>
  requireAdmin().db.collection("users").doc(uid).set(data, { merge: true })

// Vincula por PSN ID: solo se leen datos públicos y nadie entrega su contraseña
export async function POST(request: Request) {
  const session = await readSession(request)
  if (!session) return fail("Debes iniciar sesión", 401)

  const body = await request.json().catch(() => null)
  const psnId: unknown = body?.psnId
  if (typeof psnId !== "string" || !PSN_ID.test(psnId)) return fail("Ese PSN ID no es válido", 400)
  if (!psnReady()) return fail("PlayStation aún no está configurado en el servidor", 503)

  try {
    const account = await findPsnAccount(psnId)
    // Falla si la lista de juegos no es visible
    await fetchPsnGames(account.accountId)
    await saveAccount(session.uid, { psnId: account.onlineId, psnAccountId: account.accountId, psnAvatar: account.avatar })
    return NextResponse.json({ psnId: account.onlineId })
  } catch (error) {
    if (error instanceof PsnError) return fail(error.message, error.status)
    console.error("Error al vincular PlayStation:", error)
    return fail("No se pudo vincular PlayStation", 500)
  }
}

export async function DELETE(request: Request) {
  const session = await readSession(request)
  if (!session) return fail("Debes iniciar sesión", 401)

  try {
    await saveAccount(session.uid, { psnId: null, psnAccountId: null, psnAvatar: null })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("Error al desvincular PlayStation:", error)
    return fail("No se pudo desvincular PlayStation", 500)
  }
}
