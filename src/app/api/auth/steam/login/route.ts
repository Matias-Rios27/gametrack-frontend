import { NextRequest, NextResponse } from "next/server"
import { STEAM_COOKIE } from "@/lib/steam-auth"

// Entrega una sola vez el token que dejo el callback; no recibe datos del cliente
export function POST(request: NextRequest) {
  const token = request.cookies.get(STEAM_COOKIE.name)?.value
  const response = token
    ? NextResponse.json({ token })
    : NextResponse.json({ error: "No hay un inicio de sesión de Steam pendiente" }, { status: 401 })
  response.cookies.delete(STEAM_COOKIE)
  return response
}
