import "dotenv/config"
import express from "express"
import Database from "better-sqlite3"
import { mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"

const scrypt = promisify(scryptCallback)
const COOKIE = "mizu_session"
const profiles = new Set(["standard", "accessibility", "senior", "kids"])
const dbPath = resolve(process.env.DB_PATH || "./data/mizualert.sqlite")
mkdirSync(dirname(dbPath), { recursive: true })
const db = new Database(dbPath)
db.pragma("journal_mode = WAL")
db.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    username TEXT NOT NULL COLLATE NOCASE UNIQUE,
    profile TEXT NOT NULL DEFAULT 'standard',
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
`)

const sessionDays = Number.parseInt(process.env.SESSION_DAYS || "7", 10)
const sessionLifetime = (Number.isInteger(sessionDays) && sessionDays > 0 ? sessionDays : 7) * 86400000
const cookieSecure = process.env.COOKIE_SECURE === "true"
const cookieSameSite = ["lax", "strict", "none"].includes((process.env.COOKIE_SAME_SITE || "lax").toLowerCase())
  ? process.env.COOKIE_SAME_SITE.toLowerCase()
  : "lax"
const frontendOrigin = (process.env.FRONTEND_ORIGIN || "http://localhost:8443").replace(/\/$/, "")

function publicAccount(account) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    username: account.username,
    profile: account.profile === "accessibility" ? "senior" : account.profile || "standard",
  }
}
function error(response, status, message) { return response.status(status).json({ error: message }) }
function hashToken(token) { return createHash("sha256").update(token).digest("hex") }
function readCookie(request) {
  const match = request.headers.cookie?.split(";").map((value) => value.trim()).find((value) => value.startsWith("mizu_session="))
  if (!match) return null
  try { return decodeURIComponent(match.slice(match.indexOf("=") + 1)) } catch { return null }
}

const app = express()
app.disable("x-powered-by")
app.use(express.json({ limit: "16kb" }))
app.use((request, response, next) => {
  const origin = request.headers.origin
  if (origin && origin !== frontendOrigin) return error(response, 403, "This origin is not allowed.")
  if (origin) {
    response.setHeader("Access-Control-Allow-Origin", origin)
    response.setHeader("Access-Control-Allow-Credentials", "true")
    response.setHeader("Access-Control-Allow-Headers", "Content-Type")
    response.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,OPTIONS")
  }
  if (request.method === "OPTIONS") return response.sendStatus(204)
  next()
})

function requireSession(request, response, next) {
  const token = readCookie(request)
  if (!token) return error(response, 401, "Please sign in to continue.")
  const tokenHash = hashToken(token)
  const account = db.prepare(`
    SELECT accounts.* FROM sessions
    JOIN accounts ON accounts.id = sessions.account_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(tokenHash, Date.now())
  if (!account) return error(response, 401, "Your session has expired. Please sign in again.")
  request.account = account
  request.tokenHash = tokenHash
  next()
}
function createSession(accountId, response, remember = true) {
  const token = randomBytes(32).toString("base64url")
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now())
  db.prepare("INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)")
    .run(hashToken(token), accountId, Date.now() + sessionLifetime)
  response.cookie(COOKIE, token, {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSameSite,
    path: "/api",
    ...(remember ? { maxAge: sessionLifetime } : {}),
  })
}

app.get("/api/health", (_request, response) => response.json({ status: "ok" }))
app.post("/api/auth/register", async (request, response, next) => {
  try {
    const name = typeof request.body?.name === "string" ? request.body.name.trim() : ""
    const username = typeof request.body?.username === "string" ? request.body.username.trim().toLowerCase().replace(/^@/, "") : ""
    const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : ""
    const password = typeof request.body?.password === "string" ? request.body.password : ""
    let profile = typeof request.body?.profile === "string" ? request.body.profile : "standard"
    if (!profiles.has(profile)) profile = "standard"
    if (profile === "accessibility") profile = "senior"
    if (name.length < 2 || name.length > 100) return error(response, 400, "Please enter a name between 2 and 100 characters.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return error(response, 400, "Please enter a valid email address.")
    if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(username)) return error(response, 400, "Choose a valid username.")
    if (password.length < 8 || password.length > 128) return error(response, 400, "Your password must be between 8 and 128 characters.")

    const id = randomBytes(16).toString("hex")
    const salt = randomBytes(16)
    const passwordHash = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
    db.prepare("INSERT INTO accounts (id,name,email,username,profile,salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?,?)")
      .run(id, name, email, username, profile, salt.toString("hex"), passwordHash.toString("hex"), Date.now())
    const account = db.prepare("SELECT * FROM accounts WHERE id = ?").get(id)
    createSession(id, response, request.body?.remember !== false)
    response.status(201).json({ account: publicAccount(account) })
  } catch (caught) {
    if (caught?.code === "SQLITE_CONSTRAINT_UNIQUE") return error(response, 409, "An account with this email or username already exists.")
    next(caught)
  }
})
app.post("/api/auth/login", async (request, response, next) => {
  try {
    const identifier = typeof request.body?.identifier === "string" ? request.body.identifier.trim().toLowerCase().replace(/^@/, "") : ""
    const password = typeof request.body?.password === "string" ? request.body.password : ""
    if (!identifier || !password || password.length > 128) return error(response, 400, "Enter your email or username and password.")
    const account = db.prepare("SELECT * FROM accounts WHERE email = ? COLLATE NOCASE OR username = ? COLLATE NOCASE").get(identifier, identifier)
    if (!account) return error(response, 401, "Email, username, or password doesn’t match.")
    const candidate = await scrypt(password, Buffer.from(account.salt, "hex"), 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
    const stored = Buffer.from(account.password_hash, "hex")
    if (!timingSafeEqual(candidate, stored)) return error(response, 401, "Email, username, or password doesn’t match.")
    createSession(account.id, response, request.body?.remember !== false)
    response.json({ account: publicAccount(account) })
  } catch (caught) { next(caught) }
})
app.get("/api/auth/me", requireSession, (request, response) => response.json({ account: publicAccount(request.account) }))
app.patch("/api/auth/profile", requireSession, (request, response) => {
  const profile = request.body?.profile
  if (!profiles.has(profile)) return error(response, 400, "Choose a valid profile.")
  const normalized = profile === "accessibility" ? "senior" : profile
  db.prepare("UPDATE accounts SET profile = ? WHERE id = ?").run(normalized, request.account.id)
  response.json({ account: publicAccount({ ...request.account, profile: normalized }) })
})
app.post("/api/auth/logout", (request, response) => {
  const token = readCookie(request)
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token))
  response.clearCookie(COOKIE, { httpOnly: true, secure: cookieSecure, sameSite: cookieSameSite, path: "/api" })
  response.status(204).end()
})
app.use((caught, _request, response, _next) => {
  console.error(caught)
  response.status(500).json({ error: "An unexpected server error occurred." })
})

const port = Number.parseInt(process.env.PORT || "8787", 10)
const host = process.env.HOST || "127.0.0.1"
app.listen(port, host, () => console.log(`MizuAlert API listening on http://${host}:${port}`))
