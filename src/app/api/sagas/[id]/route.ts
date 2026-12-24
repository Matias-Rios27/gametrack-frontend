import { NextResponse } from "next/server"
import { fail, readSession } from "@/lib/api-auth"
import { igdbReady } from "@/lib/igdb"
import { SAGA_ID } from "@/lib/saga"
import { getSaga } from "@/lib/sagas-server"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await readSession(request))) return fail("Debes iniciar sesión", 401)

  const { id } = await params
  if (!SAGA_ID.test(id)) return fail("Saga inválida", 400)

  try {
    const saga = await getSaga(id)
    if (saga) return NextResponse.json(saga)
    return igdbReady() ? fail("No se encontró la saga", 404) : fail("Las sagas automáticas no están configuradas", 503)
  } catch (error) {
    console.error("Error al obtener la saga:", error)
    return fail("No se pudo obtener la saga", 502)
  }
}
