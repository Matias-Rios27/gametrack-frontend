import { NextResponse } from "next/server"
import { fail, readSession, requireAdmin } from "@/lib/api-auth"
import { fetchPsnGames, PsnError, psnReady } from "@/lib/psn"

// Solo entrega la biblioteca de la cuenta vinculada a quien pregunta
export async function GET(request: Request) {
  const session = await readSession(request)
  if (!session) return fail("Debes iniciar sesión", 401)
  if (!psnReady()) return fail("PlayStation aún no está configurado en el servidor", 503)

  try {
    const user = await requireAdmin().db.collection("users").doc(session.uid).get()
    const accountId = user.data()?.psnAccountId
    if (!accountId) return fail("No tienes PlayStation vinculada", 404)

    return NextResponse.json({ games: await fetchPsnGames(accountId) })
  } catch (error) {
    if (error instanceof PsnError) return fail(error.message, error.status)
    console.error("Error al obtener la biblioteca de PlayStation:", error)
    return fail("No se pudo obtener la biblioteca de PlayStation", 500)
  }
}
