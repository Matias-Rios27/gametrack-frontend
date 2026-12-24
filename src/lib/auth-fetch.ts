// Peticiones a las rutas propias con el token de la sesión
import { auth } from "@/lib/firebase"

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
  }
}

export async function authFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const user = auth.currentUser
  if (!user) throw new ApiError("Debes iniciar sesión", 401)

  const res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${await user.getIdToken()}` } })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.error || "No se pudo completar la solicitud", res.status)
  return data as T
}
