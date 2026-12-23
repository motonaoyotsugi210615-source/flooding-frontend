export type AccountProfile = "standard" | "accessibility" | "senior" | "kids"

function normalizeProfile(profile: unknown): AccountProfile {
  if (profile === "kids") return "kids"
  if (profile === "senior" || profile === "accessibility") return "senior"
  return "standard"
}

export type RegisteredLocation = {
  latitude: number
  longitude: number
  accuracy: number
  capturedAt: string
}

/**
 * "pending" means the account was just created and the user has not yet been
 * asked to share their location. Accounts created before this field existed
 * have no value and are never prompted automatically.
 */
export type LocationConsent = "pending" | "granted" | "denied" | "skipped"

export type Account = {
  id: string
  name: string
  email: string
  username: string
  profile: AccountProfile
  locationConsent?: LocationConsent
  location?: RegisteredLocation
}

/** Per-account app state stored by the backend (`/api/account/data`). */
export type AccountData = {
  downloads: string[]
  checked: string[]
  customItems: Record<string, string[]>
  notifications: boolean
}

// Local previews use Vite's same-origin /api proxy. Never ship a developer's
// localhost address in the production bundle.
const configuredApi = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, "")
const localApi = !configuredApi || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configuredApi)
const API_URL = localApi
  ? import.meta.env.DEV ? "" : "https://flooding-backend.onrender.com"
  : configuredApi

const SESSION_KEY = "mizualert.session.v2"
const demoAccount: Account = {
  id: "demo",
  name: "Aoi Sato",
  email: "aoi@example.jp",
  username: "aoi.sato",
  profile: "standard",
}

/**
 * The session is stored in localStorage ("keep me signed in") or
 * sessionStorage. A real account keeps its API token; the demo account is
 * entirely local and keeps only its profile choice.
 */
type StoredSession =
  | { kind: "api"; token: string }
  | { kind: "cookie" }
  | { kind: "demo"; profile: AccountProfile }

function readStoredSession(): { session: StoredSession; storage: Storage } | null {
  for (const storage of [sessionStorage, localStorage]) {
    try {
      const raw = storage.getItem(SESSION_KEY)
      if (!raw) continue
      const session: unknown = JSON.parse(raw)
      if (!session || typeof session !== "object" || !("kind" in session)) continue
      if (session.kind === "api" && "token" in session && typeof session.token === "string")
        return { session: { kind: "api", token: session.token }, storage }
      if (session.kind === "cookie" && !API_URL)
        return { session: { kind: "cookie" }, storage }
      if (session.kind === "demo")
        return {
          session: {
            kind: "demo",
            profile: normalizeProfile("profile" in session ? session.profile : undefined),
          },
          storage,
        }
    } catch {
      // Ignore unreadable sessions; the user will be asked to sign in again.
    }
  }
  return null
}

function storeSession(session: StoredSession, remember: boolean) {
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(SESSION_KEY, JSON.stringify(session))
  ;(remember ? sessionStorage : localStorage).removeItem(SESSION_KEY)
}

function clearSession() {
  for (const storage of [sessionStorage, localStorage]) {
    try {
      storage.removeItem(SESSION_KEY)
    } catch {
      // Storage may be unavailable; there is nothing left to clear.
    }
  }
}

function currentToken() {
  const stored = readStoredSession()
  return stored?.session.kind === "api" ? stored.session.token : null
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function api<T>(
  path: string,
  {
    method = "GET",
    body,
    token,
  }: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      "We couldn’t reach the MizuAlert server. Check your connection and try again.",
      0,
    )
  }
  if (response.status === 204) return undefined as T
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : "Something went wrong. Please try again."
    if (response.status === 401) clearSession()
    throw new ApiError(message, response.status)
  }
  if (!data || typeof data !== "object")
    throw new ApiError("The account server returned an invalid response.", response.status)
  return data as T
}

function toAccount(account: Account): Account {
  return { ...account, profile: normalizeProfile(account.profile) }
}

/**
 * Restores the signed-in account on page load. Returns null when there is no
 * session or it has expired. If the server can't be reached the stored token is
 * kept, so a later reload can still restore it.
 */
export async function restoreSession(): Promise<Account | null> {
  const stored = readStoredSession()
  if (!stored) return null
  if (stored.session.kind === "demo")
    return { ...demoAccount, profile: stored.session.profile }
  try {
    const { account } = await api<{ account: Account }>("/auth/me", {
      token: stored.session.kind === "api" ? stored.session.token : null,
    })
    return toAccount(account)
  } catch {
    return null
  }
}

function saveLogin(token: string | undefined, remember: boolean) {
  if (token) storeSession({ kind: "api", token }, remember)
  else if (!API_URL) storeSession({ kind: "cookie" }, remember)
  else throw new Error("The account server did not return a session.")
}

export async function createAccount(
  name: string,
  username: string,
  email: string,
  password: string,
  remember: boolean,
  profile: AccountProfile = "standard",
): Promise<Account> {
  name = name.trim()
  username = username.trim().toLowerCase().replace(/^@/, "")
  email = email.trim().toLowerCase()
  if (name.length < 2)
    throw new Error("Please enter a name with at least two characters.")
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("Please enter a valid email address.")
  if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(username))
    throw new Error(
      "Choose a username with 3–24 letters, numbers, dots, dashes, or underscores.",
    )
  if (password.length < 8)
    throw new Error("Your password needs at least 8 characters.")
  const { account, token } = await api<{ account: Account; token?: string }>(
    "/auth/register",
    {
      method: "POST",
      body: { name, username, email, password, profile, remember },
    },
  )
  saveLogin(token, remember)
  return toAccount(account)
}

export async function signIn(
  identifier: string,
  password: string,
  remember: boolean,
): Promise<Account> {
  const { account, token } = await api<{ account: Account; token?: string }>(
    "/auth/login",
    {
      method: "POST",
      body: { identifier: identifier.trim(), password, remember },
    },
  )
  saveLogin(token, remember)
  return toAccount(account)
}

export async function updateAccountProfile(
  account: Account,
  profile: AccountProfile,
): Promise<Account> {
  if (account.id === "demo") {
    const stored = readStoredSession()
    if (stored?.session.kind === "demo")
      stored.storage.setItem(SESSION_KEY, JSON.stringify({ kind: "demo", profile }))
    return { ...account, profile }
  }
  const result = await api<{ account: Account }>("/auth/profile", {
    method: "PATCH",
    body: { profile },
    token: currentToken(),
  })
  return toAccount(result.account)
}

export async function updateAccountLocation(
  account: Account,
  locationConsent: LocationConsent,
  location?: RegisteredLocation,
): Promise<Account> {
  if (account.id === "demo")
    return { ...account, locationConsent, location: location ?? account.location }
  const result = await api<{ account: Account }>("/auth/location", {
    method: "PATCH",
    body: { locationConsent, ...(location ? { location } : {}) },
    token: currentToken(),
  })
  return toAccount(result.account)
}

export async function loadAccountData(): Promise<AccountData> {
  const { data } = await api<{ data: AccountData }>("/account/data", {
    token: currentToken(),
  })
  return data
}

export async function saveAccountData(
  data: Partial<AccountData>,
): Promise<AccountData> {
  const result = await api<{ data: AccountData }>("/account/data", {
    method: "PUT",
    body: data,
    token: currentToken(),
  })
  return result.data
}

/** アプリの利用者が向かっている人数(避難所の共通IDごと)。 */
export async function loadEvacuationCounts(ids: string[]) {
  const { counts } = await api<{ counts: Record<string, number> }>(
    `/evacuations?shelters=${ids.join(",")}`,
  )
  return counts
}

export async function loadMyEvacuation() {
  const result = await api<{ shelterId: string | null }>("/evacuations/me", {
    token: currentToken(),
  })
  return result.shelterId
}

export async function saveMyEvacuation(shelterId: string | null) {
  await api("/evacuations", {
    method: "POST",
    body: { shelterId },
    token: currentToken(),
  })
}

// ---- 親子のつながりと「たすけを よぶ」 ----
export type HelpShelter = {
  id: string
  name: string
  address: string
  lat: number
  lng: number
}
export type HelpRequest = {
  latitude: number | null
  longitude: number | null
  accuracy: number | null
  createdAt: number
  answer: "pickup" | "meet" | null
  parentName: string | null
  shelter: HelpShelter | null
}
export type HelpState = {
  parents: { id: string; name: string }[]
  children: { id: string; name: string; help: HelpRequest | null }[]
  mine: HelpRequest | null
}

export function loadHelp() {
  return api<HelpState>("/help", { token: currentToken() })
}
function post<T>(path: string, body: unknown) {
  return api<T>(path, { method: "POST", body, token: currentToken() })
}
export const makeLinkCode = () => post<{ code: string }>("/family/code", {})
export const linkParent = (code: string) =>
  post<HelpState>("/family/link", { code })
export const unlinkFamily = (id: string) =>
  post<HelpState>("/family/unlink", { id })
export const sendHelp = () => post<HelpState>("/help", {})
export const sendHelpLocation = (
  latitude: number,
  longitude: number,
  accuracy: number,
) => post<HelpState>("/help", { latitude, longitude, accuracy, update: true })
export const answerHelp = (
  childId: string,
  answer: "pickup" | "meet",
  shelter?: HelpShelter,
) => post<HelpState>("/help/answer", { childId, answer, shelter })
export const endHelp = (childId?: string) =>
  post<HelpState>("/help/end", childId ? { childId } : {})

export function enterDemo(profile: AccountProfile = "standard"): Account {
  storeSession({ kind: "demo", profile }, false)
  return { ...demoAccount, profile }
}

export function signOut() {
  const session = readStoredSession()?.session
  clearSession()
  // Revoke the session on the server; the user is signed out locally either way.
  if (session && session.kind !== "demo")
    api("/auth/logout", { method: "POST", token: session.kind === "api" ? session.token : null }).catch(() => {})
}
