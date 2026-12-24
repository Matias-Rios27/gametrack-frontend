import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { cookieOptions, FLOW_SECONDS, LINK_COOKIE, STATE_COOKIE, steamLoginUrl } from "@/lib/steam-auth"

// Inicio de sesión con Steam
export function GET() {
  const state = randomUUID()
  const response = NextResponse.redirect(steamLoginUrl(state))
  response.cookies.set({ ...STATE_COOKIE, value: state, ...cookieOptions(FLOW_SECONDS) })
  // Una vinculación abandonada no debe convertir este inicio de sesión en vinculación
  response.cookies.delete(LINK_COOKIE)
  return response
}
