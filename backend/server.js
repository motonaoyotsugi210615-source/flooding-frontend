import "dotenv/config"
import express from "express"
import Database from "better-sqlite3"
import { mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { createHash, randomBytes, randomInt, scrypt as scryptCallback, timingSafeEqual } from "node:crypto"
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
  CREATE TABLE IF NOT EXISTS evacuations (
    account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    shelter_id TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS family_links (
    child_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    parent_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    PRIMARY KEY (child_id, parent_id)
  );
  CREATE TABLE IF NOT EXISTS link_codes (
    parent_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    code TEXT NOT NULL UNIQUE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS help_requests (
    child_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    latitude REAL,
    longitude REAL,
    accuracy REAL,
    created_at INTEGER NOT NULL,
    answer TEXT,
    parent_id TEXT,
    shelter TEXT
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
// 避難先の人数。1人につき1か所だけで、3時間たつと数えません。現在地は保存しません。
const evacuationLifetime = 3 * 60 * 60 * 1000
const shelterId = /^E\d{13}$/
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
// 返すのは人数だけです。だれが向かっているかは返しません。
app.get("/api/evacuations", (request, response) => {
  const ids = typeof request.query.shelters === "string" ? [...new Set(request.query.shelters.split(","))] : []
  if (!ids.length || ids.length > 10 || !ids.every((id) => shelterId.test(id)))
    return error(response, 400, "Choose valid shelters.")
  const count = db.prepare("SELECT COUNT(*) AS total FROM evacuations WHERE shelter_id = ? AND created_at > ?")
  const since = Date.now() - evacuationLifetime
  response.set("Cache-Control", "no-store")
  response.json({ counts: Object.fromEntries(ids.map((id) => [id, count.get(id, since).total])) })
})
app.get("/api/evacuations/me", requireSession, (request, response) => {
  const row = db.prepare("SELECT shelter_id FROM evacuations WHERE account_id = ? AND created_at > ?")
    .get(request.account.id, Date.now() - evacuationLifetime)
  response.set("Cache-Control", "no-store")
  response.json({ shelterId: row?.shelter_id ?? null })
})
app.post("/api/evacuations", requireSession, (request, response) => {
  const id = request.body?.shelterId
  if (id !== null && !(typeof id === "string" && shelterId.test(id))) return error(response, 400, "Choose a valid shelter.")
  db.prepare("DELETE FROM evacuations WHERE account_id = ? OR created_at <= ?")
    .run(request.account.id, Date.now() - evacuationLifetime)
  if (id) db.prepare("INSERT INTO evacuations (account_id, shelter_id, created_at) VALUES (?, ?, ?)")
    .run(request.account.id, id, Date.now())
  response.json({ shelterId: id })
})
// ---- 親子のつながりと「たすけを よぶ」 ----
// 助けの知らせと子どもの場所を見られるのは、つながっている保護者だけです。
const helpLifetime = 3 * 60 * 60 * 1000
const codeLifetime = 10 * 60 * 1000
function purgeHelp() {
  db.prepare("DELETE FROM help_requests WHERE created_at <= ?").run(Date.now() - helpLifetime)
  db.prepare("DELETE FROM link_codes WHERE expires_at <= ?").run(Date.now())
}
purgeHelp()
setInterval(purgeHelp, 60000).unref()

const linked = (childId, parentId) =>
  Boolean(db.prepare("SELECT 1 FROM family_links WHERE child_id = ? AND parent_id = ?").get(childId, parentId))
function helpState(id) {
  purgeHelp()
  const parents = db.prepare("SELECT accounts.id, accounts.name FROM family_links JOIN accounts ON accounts.id = parent_id WHERE child_id = ?").all(id)
  const children = db.prepare("SELECT accounts.id, accounts.name FROM family_links JOIN accounts ON accounts.id = child_id WHERE parent_id = ?").all(id)
  const read = (childId) => {
    const row = db.prepare("SELECT help_requests.*, accounts.name AS parent_name FROM help_requests LEFT JOIN accounts ON accounts.id = parent_id WHERE child_id = ?").get(childId)
    return row
      ? {
          latitude: row.latitude,
          longitude: row.longitude,
          accuracy: row.accuracy,
          createdAt: row.created_at,
          answer: row.answer,
          parentName: row.parent_name,
          shelter: row.shelter ? JSON.parse(row.shelter) : null,
        }
      : null
  }
  return {
    parents,
    children: children.map((child) => ({ ...child, help: read(child.id) })),
    mine: read(id),
  }
}
function sendHelpState(request, response) {
  response.set("Cache-Control", "no-store")
  response.json(helpState(request.account.id))
}
const validPoint = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180

app.get("/api/help", requireSession, sendHelpState)
app.post("/api/family/code", requireSession, (request, response) => {
  purgeHelp()
  let code
  do code = String(randomInt(0, 1000000)).padStart(6, "0")
  while (db.prepare("SELECT 1 FROM link_codes WHERE code = ?").get(code))
  db.prepare("INSERT OR REPLACE INTO link_codes (parent_id, code, expires_at) VALUES (?, ?, ?)")
    .run(request.account.id, code, Date.now() + codeLifetime)
  response.set("Cache-Control", "no-store")
  response.json({ code })
})
// 番号の当てずっぽうを防ぐため、10分間に5回までです。
const linkAttempts = new Map()
app.post("/api/family/link", requireSession, (request, response) => {
  purgeHelp()
  const now = Date.now()
  const recent = (linkAttempts.get(request.account.id) ?? []).filter((time) => time > now - codeLifetime)
  if (recent.length >= 5) return error(response, 429, "Too many tries. Please wait 10 minutes.")
  linkAttempts.set(request.account.id, [...recent, now])
  const code = typeof request.body?.code === "string" ? request.body.code : ""
  const row = db.prepare("SELECT parent_id FROM link_codes WHERE code = ?").get(code)
  if (!row || row.parent_id === request.account.id) return error(response, 400, "That code is not valid.")
  db.prepare("INSERT OR IGNORE INTO family_links (child_id, parent_id) VALUES (?, ?)").run(request.account.id, row.parent_id)
  db.prepare("DELETE FROM link_codes WHERE parent_id = ?").run(row.parent_id)
  linkAttempts.delete(request.account.id)
  sendHelpState(request, response)
})
app.post("/api/family/unlink", requireSession, (request, response) => {
  const other = typeof request.body?.id === "string" ? request.body.id : ""
  db.prepare("DELETE FROM family_links WHERE (child_id = ? AND parent_id = ?) OR (child_id = ? AND parent_id = ?)")
    .run(request.account.id, other, other, request.account.id)
  sendHelpState(request, response)
})
app.post("/api/help", requireSession, (request, response) => {
  purgeHelp()
  const { latitude, longitude, accuracy } = request.body ?? {}
  const located = validPoint(latitude, longitude)
  if (!located && (latitude !== undefined || longitude !== undefined)) return error(response, 400, "That location is not valid.")
  if (!db.prepare("SELECT 1 FROM family_links WHERE child_id = ?").get(request.account.id))
    return error(response, 409, "No parent is linked.")
  if (request.body?.update === true) {
    // 場所だけの追加。すでに終わった知らせは復活させません。
    if (located) db.prepare("UPDATE help_requests SET latitude = ?, longitude = ?, accuracy = ? WHERE child_id = ?")
      .run(latitude, longitude, Number.isFinite(accuracy) ? accuracy : null, request.account.id)
  } else
    db.prepare("INSERT OR IGNORE INTO help_requests (child_id, latitude, longitude, accuracy, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(request.account.id, located ? latitude : null, located ? longitude : null, Number.isFinite(accuracy) ? accuracy : null, Date.now())
  sendHelpState(request, response)
})
app.post("/api/help/answer", requireSession, (request, response) => {
  const { childId, answer, shelter } = request.body ?? {}
  if (typeof childId !== "string" || !linked(childId, request.account.id)) return error(response, 403, "This child is not linked to you.")
  if (answer !== "pickup" && answer !== "meet") return error(response, 400, "Choose a valid answer.")
  const good = shelter && shelterId.test(shelter.id) && validPoint(shelter.lat, shelter.lng) &&
    [shelter.name, shelter.address].every((text) => typeof text === "string" && text.length <= 200)
  if ((shelter || answer === "meet") && !good) return error(response, 400, "Choose a valid shelter.")
  const saved = good ? JSON.stringify({ id: shelter.id, name: shelter.name, address: shelter.address, lat: shelter.lat, lng: shelter.lng }) : null
  const result = db.prepare("UPDATE help_requests SET answer = ?, parent_id = ?, shelter = ? WHERE child_id = ?")
    .run(answer, request.account.id, saved, childId)
  if (!result.changes) return error(response, 404, "This request has already ended.")
  sendHelpState(request, response)
})
app.post("/api/help/end", requireSession, (request, response) => {
  const childId = request.body?.childId ?? request.account.id
  if (childId !== request.account.id && !linked(childId, request.account.id)) return error(response, 403, "This child is not linked to you.")
  db.prepare("DELETE FROM help_requests WHERE child_id = ?").run(childId)
  sendHelpState(request, response)
})
app.use((caught, _request, response, _next) => {
  console.error(caught)
  response.status(500).json({ error: "An unexpected server error occurred." })
})

const port = Number.parseInt(process.env.PORT || "8787", 10)
const host = process.env.HOST || "127.0.0.1"
app.listen(port, host, () => console.log(`MizuAlert API listening on http://${host}:${port}`))
