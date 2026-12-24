// Autenticación y vinculación con Steam OpenID: solo se usa en el servidor
import { adminAuth, adminDb } from "@/lib/firebase-admin"

const STEAM_OPENID_URL = "https://steamcommunity.com/openid/login"
const CLAIMED_ID = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/

// Tiempo para completar el paso por Steam
export const FLOW_SECONDS = 600

export const STEAM_COOKIE = { name: "steam_token", path: "/api/auth/steam/login" }
// Amarra el retorno de Steam al navegador que inició el flujo
export const STATE_COOKIE = { name: "steam_state", path: "/api/auth/steam" }
// Sesión de quien está vinculando su cuenta
export const LINK_COOKIE = { name: "steam_link", path: "/api/auth/steam" }

// Cookies que JavaScript no puede leer
export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge,
})

// La URL de la app sale de la configuración, nunca de la cabecera Host
export function appUrl(path: string) {
  const base = process.env.APP_URL
  if (!base) throw new Error("Falta la variable APP_URL")
  return new URL(path, base)
}

export function requireAdmin() {
  if (!adminAuth || !adminDb) throw new Error("Firebase Admin no está configurado")
  return { auth: adminAuth, db: adminDb }
}

function callbackUrl(state: string) {
  const url = appUrl("/api/auth/steam/callback")
  url.searchParams.set("state", state)
  return url.href
}

export function steamLoginUrl(state: string) {
  const url = new URL(STEAM_OPENID_URL)
  url.search = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": callbackUrl(state),
    "openid.realm": appUrl("/").origin,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  }).toString()
  return url
}

// Devuelve el SteamID solo si Steam confirma la respuesta y fue emitida para este flujo
export async function verifySteamId(params: URLSearchParams, state: string | undefined) {
  // Un solo valor por parámetro: se valida lo mismo que se envía a Steam
  const data = Object.fromEntries([...params].filter(([key]) => key.startsWith("openid.")))
  if (!state || data["openid.return_to"] !== callbackUrl(state)) return null

  const signed = (data["openid.signed"] ?? "").split(",")
  if (!signed.includes("claimed_id") || !signed.includes("return_to")) return null

  const match = data["openid.claimed_id"]?.match(CLAIMED_ID)
  if (!match) return null

  const res = await fetch(STEAM_OPENID_URL, {
    method: "POST",
    body: new URLSearchParams({ ...data, "openid.mode": "check_authentication" }),
  })
  const text = await res.text()
  return text.includes("is_valid:true") ? match[1] : null
}

const findBySteamId = (steamId: string) => requireAdmin().db.collection("users").where("steamId", "==", steamId)

// Busca o crea el usuario de ese SteamID y firma su token de Firebase
export async function createSteamToken(steamId: string) {
  const { auth, db } = requireAdmin()
  const snapshot = await findBySteamId(steamId).limit(1).get()
  if (!snapshot.empty) return auth.createCustomToken(snapshot.docs[0].id)

  const name = `Steam User ${steamId}`
  const { uid } = await auth.createUser({ displayName: name })
  await db.collection("users").doc(uid).set({ name, steamId, fecha_creacion: new Date().toISOString() })
  return auth.createCustomToken(uid)
}

// Nombre y avatar públicos; si Steam no responde, la vinculación sigue sin ellos
async function fetchSteamProfile(steamId: string) {
  const empty = { steamName: null, steamAvatar: null }
  const key = process.env.STEAM_API_KEY
  if (!key) return empty
  try {
    const res = await fetch(
      `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${key}&steamids=${steamId}`
    )
    const player = (await res.json()).response?.players?.[0]
    return { steamName: player?.personaname ?? null, steamAvatar: player?.avatar ?? null }
  } catch {
    return empty
  }
}

// Una cuenta de Steam pertenece a un solo usuario
export async function linkSteam(uid: string, steamId: string) {
  const owners = await findBySteamId(steamId).get()
  if (owners.docs.some((doc) => doc.id !== uid)) return "in_use" as const

  const profile = await fetchSteamProfile(steamId)
  await requireAdmin().db.collection("users").doc(uid).set({ steamId, ...profile }, { merge: true })
  return "linked" as const
}

export async function unlinkSteam(uid: string) {
  const { auth, db } = requireAdmin()
  // Las cuentas creadas con Steam no tienen otro acceso: desvincular las dejaría inaccesibles
  const { providerData } = await auth.getUser(uid)
  if (providerData.length === 0) return false

  await db.collection("users").doc(uid).set({ steamId: null, steamName: null, steamAvatar: null }, { merge: true })
  return true
}
