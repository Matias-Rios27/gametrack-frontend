import { NextRequest, NextResponse } from "next/server"
import {
  appUrl,
  cookieOptions,
  createSteamToken,
  LINK_COOKIE,
  linkSteam,
  STATE_COOKIE,
  STEAM_COOKIE,
  verifySteamId,
} from "@/lib/steam-auth"
import { requireAdmin } from "@/lib/api-auth"

const redirectTo = (path: string) => NextResponse.redirect(appUrl(path))

// Vincula la cuenta si hay una sesión pendiente; si no, inicia sesión
async function handleReturn(request: NextRequest, linkSession: string | undefined) {
  const state = request.cookies.get(STATE_COOKIE.name)?.value
  const steamId = await verifySteamId(request.nextUrl.searchParams, state)
  if (!steamId) throw new Error("Respuesta de Steam no válida")

  if (linkSession) {
    const { uid } = await requireAdmin().auth.verifySessionCookie(linkSession)
    return redirectTo(`/profile?steam=${await linkSteam(uid, steamId)}`)
  }

  const response = redirectTo("/login?steam=ok")
  // El token dura 2 minutos en la cookie
  response.cookies.set({ ...STEAM_COOKIE, value: await createSteamToken(steamId), ...cookieOptions(120) })
  return response
}

export async function GET(request: NextRequest) {
  const linkSession = request.cookies.get(LINK_COOKIE.name)?.value
  let response: NextResponse
  try {
    response = await handleReturn(request, linkSession)
  } catch (error) {
    console.error("Error en el retorno de Steam:", error)
    response = redirectTo(`${linkSession ? "/profile" : "/login"}?steam=error`)
  }
  response.cookies.delete(STATE_COOKIE)
  response.cookies.delete(LINK_COOKIE)
  return response
}
