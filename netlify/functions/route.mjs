// 公開サイト用の経路検索。APIキーはNetlifyの環境変数 ORS_API_KEY に置き、ブラウザには送りません。
const BASE = "https://api.heigit.org/openrouteservice"
const MODES = new Set(["foot-walking", "driving-car"])

const reply = (status, body) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  })
// 日本の中の [経度, 緯度] だけを受け付けます。
const inJapan = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  p.every(Number.isFinite) &&
  p[0] >= 122 && p[0] <= 154 && p[1] >= 20 && p[1] <= 46

export default async (request) => {
  if (request.method !== "POST") return reply(405, { error: "method" })
  // ほかのサイトから使われないようにします。
  const origin = request.headers.get("origin")
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== new URL(request.url).host)
    return reply(403, { error: "origin" })
  const key = process.env.ORS_API_KEY
  if (!key) return reply(501, { error: "not_configured" })

  const text = await request.text()
  if (text.length > 20000) return reply(413, { error: "size" })
  let body
  try {
    body = JSON.parse(text)
  } catch {
    return reply(400, { error: "json" })
  }
  const { mode, coordinates, options } = body ?? {}
  if (!MODES.has(mode) || !Array.isArray(coordinates) || coordinates.length !== 2 || !coordinates.every(inJapan))
    return reply(400, { error: "request" })

  try {
    const response = await fetch(`${BASE}/v2/directions/${mode}/geojson`, {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: JSON.stringify({
        coordinates,
        options: { avoid_polygons: options?.avoid_polygons },
      }),
      signal: AbortSignal.timeout(9000),
      redirect: "error",
    })
    return reply(response.status, await response.text())
  } catch {
    return reply(504, { error: "unavailable" })
  }
}

// 同じ人からの使いすぎを防ぎます(1分に20回まで)。
export const config = {
  path: "/route-search",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
}
