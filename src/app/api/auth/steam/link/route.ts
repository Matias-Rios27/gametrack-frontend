import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import {
  cookieOptions,
  FLOW_SECONDS,
  LINK_COOKIE,
  requireAdmin,
  STATE_COOKIE,
  steamLoginUrl,
  unlinkSteam,
} from "@/lib/steam-auth"

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

// El usuario se identifica con su token de Firebase, nunca con un dato del cuerpo
async function readSession(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]
  if (!token) return null
  try {
    const { uid } = await requireAdmin().auth.verifyIdToken(token)
    return { uid, token }
  } catch {
    return null
  }
}

// Prepara la vinculación y devuelve la URL de Steam
export async function POST(request: Request) {
  const session = await readSession(request)
  if (!session) return fail("Debes iniciar sesión", 401)

  try {
    const state = randomUUID()
    const sessionCookie = await requireAdmin().auth.createSessionCookie(session.token, {
      expiresIn: FLOW_SECONDS * 1000,
    })
    const response = NextResponse.json({ url: steamLoginUrl(state).href })
    response.cookies.set({ ...STATE_COOKIE, value: state, ...cookieOptions(FLOW_SECONDS) })
    response.cookies.set({ ...LINK_COOKIE, value: sessionCookie, ...cookieOptions(FLOW_SECONDS) })
    return response
  } catch (error) {
    console.error("Error al iniciar la vinculación con Steam:", error)
    return fail("No se pudo iniciar la vinculación con Steam", 500)
  }
}

export async function DELETE(request: Request) {
  const session = await readSession(request)
  if (!session) return fail("Debes iniciar sesión", 401)

  try {
    const unlinked = await unlinkSteam(session.uid)
    if (!unlinked) return fail("Steam es tu único método de acceso: no puedes desvincularlo", 409)
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("Error al desvincular Steam:", error)
    return fail("No se pudo desvincular la cuenta de Steam", 500)
  }
}
