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

type StoredAccount = Account & {
  salt: string
  passwordHash: string
}

const ACCOUNTS_KEY = "floodguard.demo.accounts.v1"
const SESSION_KEY = "floodguard.demo.session.v1"
const demoAccount: Account = {
  id: "demo",
  name: "Aoi Sato",
  email: "aoi@example.jp",
  username: "aoi.sato",
  profile: "standard",
}
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000

function getAccounts(): StoredAccount[] {
  const value: unknown = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]")
  if (
    !Array.isArray(value) ||
    !value.every(
      (account) =>
        account &&
        typeof account.id === "string" &&
        typeof account.name === "string" &&
        typeof account.email === "string" &&
        (typeof account.username === "string" ||
          typeof account.username === "undefined") &&
        (typeof account.profile === "undefined" ||
          account.profile === "standard" ||
          account.profile === "accessibility" ||
          account.profile === "senior" ||
          account.profile === "kids") &&
        typeof account.salt === "string" &&
        typeof account.passwordHash === "string",
    )
  )
    throw new Error(
      "Your local demo accounts could not be read. Please try a different browser.",
    )
  return value.map((account) => ({
    ...account,
    username:
      account.username ||
      account.email.split("@")[0].replace(/[^a-z0-9._]/gi, "") ||
      `member-${account.id.slice(0, 6)}`,
    profile:
      normalizeProfile(account.profile),
  }))
}

function publicAccount(account: Account): Account {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    username: account.username,
    profile: account.profile,
    locationConsent: account.locationConsent,
    location: account.location,
  }
}

async function hashPassword(password: string, salt: string) {
  if (!globalThis.crypto?.subtle)
    throw new Error(
      "Account creation requires a secure browser connection (HTTPS).",
    )
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  )
  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256,
  )
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")
}

function saveSession(account: Account, remember: boolean) {
  const session = JSON.stringify({
    id: account.id,
    profile: account.profile,
    expiresAt: Date.now() + SESSION_DURATION,
  })
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(SESSION_KEY, session)
  ;(remember ? sessionStorage : localStorage).removeItem(SESSION_KEY)
  return publicAccount(account)
}

export async function readSession(): Promise<Account | null> {
  try {
    const data = await apiRequest<{ account: Account }>("/api/auth/me")
    return publicAccount(data.account)
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("The account server is unavailable")) {
      return readLocalDemoSession()
    }
  }
  return readLocalDemoSession()
}

function readLocalDemoSession(): Account | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as { id?: string; profile?: unknown; expiresAt?: number }
    if (session.id !== "demo" || typeof session.expiresAt !== "number" || session.expiresAt < Date.now()) return null
    return { ...demoAccount, profile: normalizeProfile(session.profile) }
  } catch {
    return null
  }
}

export async function createAccount(
  name: string,
  username: string,
  email: string,
  password: string,
  remember: boolean,
  profile: AccountProfile = "standard",
): Promise<Account> {
  const data = await apiRequest<{ account: Account }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, username, email, password, remember, profile }),
  })
  return publicAccount(data.account)
}

export async function signIn(
  identifier: string,
  password: string,
  remember: boolean,
): Promise<Account> {
  const data = await apiRequest<{ account: Account }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password, remember }),
  })
  return publicAccount(data.account)
}

export async function updateAccountProfile(
  account: Account,
  profile: AccountProfile,
): Promise<Account> {
  if (account.id === "demo") {
    const updatedAccount = { ...account, profile }
    for (const storage of [sessionStorage, localStorage]) {
      const rawSession = storage.getItem(SESSION_KEY)
      if (!rawSession) continue
      try {
        const session = JSON.parse(rawSession) as Record<string, unknown>
        if (session.id === account.id) {
          storage.setItem(SESSION_KEY, JSON.stringify({ ...session, profile }))
        }
      } catch {
        // Keep the demo account usable if stale session data is malformed.
      }
    }
    return updatedAccount
  }

  const data = await apiRequest<{ account: Account }>("/api/auth/profile", {
    method: "PATCH",
    body: JSON.stringify({ profile }),
  })
  return publicAccount(data.account)
}

export async function signOut(): Promise<void> {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
  try {
    await apiRequest("/api/auth/logout", { method: "POST", body: "{}" })
  } catch {
    // Local sign-out still succeeds if the account server is unreachable.
  }
}

export function updateAccountLocation(
  account: Account,
  locationConsent: LocationConsent,
  location?: RegisteredLocation,
): Account {
  const updatedAccount: Account = {
    ...account,
    locationConsent,
    location: location ?? account.location,
  }
  if (account.id !== "demo") {
    const accounts = getAccounts().map((storedAccount) =>
      storedAccount.id === account.id
        ? {
            ...storedAccount,
            locationConsent,
            location: updatedAccount.location,
          }
        : storedAccount,
    )
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  }
  return updatedAccount
}

export function enterDemo(): Account {
  return saveSession(demoAccount, false)
}

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "")

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new Error("The account server is unavailable. Start the backend or explore the demo.")
  }

  const data = await response.json().catch(() => null) as
    | { account?: Account; error?: string }
    | null

  if (!response.ok) {
    throw new Error(data?.error || "The account server could not complete your request.")
  }
  return data as T
}
