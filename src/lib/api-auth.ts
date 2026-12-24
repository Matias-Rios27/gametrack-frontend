// Utilidades de las rutas que exigen sesión: solo se usa en el servidor
import { NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase-admin"

export function requireAdmin() {
  if (!adminAuth || !adminDb) throw new Error("Firebase Admin no está configurado")
  return { auth: adminAuth, db: adminDb }
}

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

// El usuario se identifica con su token de Firebase, nunca con un dato del cuerpo
export async function readSession(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]
  if (!token) return null
  try {
    const { uid } = await requireAdmin().auth.verifyIdToken(token)
    return { uid, token }
  } catch {
    return null
  }
}
