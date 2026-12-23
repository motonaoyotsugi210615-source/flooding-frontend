// Leaflet points are [lat, lng]. Only the GeoJSON boundary uses [lng, lat].
export type Point = [number, number]
export type Mode = "foot-walking" | "driving-car"
export type Shelter = { id: string; point: Point; name: string }
export type Route = { path: Point[]; meters: number; seconds: number }
export type Result = {
  route?: Route
  cached?: boolean
  error?: keyof typeof messages
}
declare const CONFIG: { ORS_API_KEY?: string; ORS_BASE?: string }

const messages = {
  config: [
    "Route search is not set up yet.",
    "経路検索はまだ設定されていません。",
  ],
  denied: [
    "403: API key rejected. Check config.js.",
    "403：APIキーが拒否されました。config.js を確認してください。",
  ],
  bad: [
    "400: Invalid route request. Check the points and danger areas.",
    "400：経路の指定が不正です。地点や危険区域を確認してください。",
  ],
  road: [
    "No routable point found. Select a point closer to a road.",
    "道路から離れすぎています。道路の近くを選択してください。",
  ],
  limit: [
    "Too many requests right now. Showing the straight line to the nearest shelter.",
    "リクエストが多いため、最寄りの避難所への直線を表示しています。",
  ],
  timeout: [
    "Walking search timed out. Try Car mode.",
    "徒歩の検索がタイムアウトしました。車モードをお試しください。",
  ],
  network: [
    "No response. Check your connection and try again.",
    "応答がありません。接続を確認して再試行してください。",
  ],
  distance: [
    "Routes avoiding danger areas are limited to 150 km.",
    "危険区域を避ける経路は150 kmまでです。",
  ],
  blocked: [
    "No route avoiding the marked area was found.",
    "指定の危険区域を避ける経路が見つかりません。",
  ],
  service: [
    "Route service unavailable. Please try again later.",
    "経路サービスを利用できません。時間をおいて再試行してください。",
  ],
}
export function routeMessage(error: keyof typeof messages, ja: boolean) {
  return messages[error][ja ? 1 : 0]
}

const rad = Math.PI / 180
export function distance(a: Point, b: Point) {
  const h =
    Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
    Math.cos(a[0] * rad) *
      Math.cos(b[0] * rad) *
      Math.sin(((b[1] - a[1]) * rad) / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)))
}
export function nearest(start: Point, shelters: Shelter[]) {
  return [...shelters]
    .sort((a, b) => distance(start, a.point) - distance(start, b.point))
    .slice(0, 3)
}

function cross(a: Point, b: Point, p: Point) {
  return (b[1] - a[1]) * (p[0] - a[0]) - (b[0] - a[0]) * (p[1] - a[1])
}
function inside(p: Point, ring: Point[]) {
  let hit = false
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length]
    if (
      a[0] > p[0] !== b[0] > p[0] &&
      p[1] < a[1] + ((p[0] - a[0]) * (b[1] - a[1])) / (b[0] - a[0])
    )
      hit = !hit
  }
  return hit
}
// Check every returned segment, including endpoints and boundary touches.
function blocked(path: Point[], ring: Point[]) {
  if (inside(path[0], ring)) return true
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    for (let j = 0; j < ring.length; j++) {
      const c = ring[j],
        d = ring[(j + 1) % ring.length]
      if (
        [0, 1].some(
          (k) =>
            Math.max(a[k], b[k]) < Math.min(c[k], d[k]) ||
            Math.max(c[k], d[k]) < Math.min(a[k], b[k]),
        )
      )
        continue
      if (
        cross(a, b, c) * cross(a, b, d) <= 0 &&
        cross(c, d, a) * cross(c, d, b) <= 0
      )
        return true
    }
  }
  return false
}

const geo = ([lat, lon]: Point): Point => [lon, lat]
function clip(ring: Point[], axis: 0 | 1, mid: number, side: number) {
  const result: Point[] = []
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    if ((a[axis] - mid) * side >= 0) result.push(a)
    if ((a[axis] - mid) * (b[axis] - mid) < 0) {
      const t = (mid - a[axis]) / (b[axis] - a[axis])
      const p: Point = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
      p[axis] = mid
      result.push(p)
    }
  })
  return result
}
// Split the existing simple danger outlines; use a conservative bounding box
// so every piece is below both ORS limits, even at the equator.
export function avoidance(areas: Point[][]) {
  const polygons: Point[][][] = []
  function add(ring: Point[]) {
    if (ring.length < 3) throw Error()
    const lat = ring.map((p) => p[0]),
      lng = ring.map((p) => p[1])
    const south = Math.min(...lat),
      north = Math.max(...lat),
      west = Math.min(...lng),
      east = Math.max(...lng)
    const h = (north - south) * 112,
      w = (east - west) * 112
    if (h > 20 || w > 20 || h * w > 200) {
      const axis = h > w ? 0 : 1
      const mid = axis === 0 ? (north + south) / 2 : (west + east) / 2
      add(clip(ring, axis, mid, -1))
      add(clip(ring, axis, mid, 1))
      return
    }
    const points = ring.map(geo)
    if (
      ring.reduce(
        (s, p, i) => s + cross(ring[0], p, ring[(i + 1) % ring.length]),
        0,
      ) < 0
    )
      points.reverse()
    polygons.push([[...points, points[0]]])
  }
  areas.forEach((area) => add(area))
  return polygons.length === 1
    ? { type: "Polygon", coordinates: polygons[0] }
    : { type: "MultiPolygon", coordinates: polygons }
}

const cache = new Map<string, { at: number; route: Route }>()
const pending = new Map<string, Promise<Result>>()
function valid(p: Point) {
  return (
    Array.isArray(p) &&
    Number.isFinite(p[0]) &&
    Number.isFinite(p[1]) &&
    Math.abs(p[0]) <= 90 &&
    Math.abs(p[1]) <= 180
  )
}
export async function searchRoute(
  start: Point,
  shelter: Shelter,
  mode: Mode,
  areas: Point[][],
): Promise<Result> {
  const end = shelter.point
  if (
    !valid(start) ||
    !valid(end) ||
    !areas.length ||
    areas.some((r) => r.length < 3 || !r.every(valid))
  )
    return { error: "bad" }
  if (distance(start, end) > 150000) return { error: "distance" }
  if (areas.some((r) => blocked([start, start], r) || blocked([end, end], r)))
    return { error: "blocked" }
  const y = Math.round(start[0] * 1112)
  const x = Math.round(start[1] * 1112 * Math.cos((y / 1112) * rad))
  // The complete outline is the version: any change invalidates the key.
  const id = JSON.stringify([y, x, shelter.id, end, mode, areas])
  // A nearby start may be across a hazard from the previously snapped road.
  const entry = cache.get(id)
  const saved =
    entry && !areas.some((r) => blocked([start, entry.route.path[0]], r))
      ? entry
      : undefined
  if (saved && Date.now() - saved.at < 600000)
    return { route: saved.route, cached: true }
  const existing = pending.get(id)
  if (existing) {
    const result = await existing
    if (
      result.route &&
      areas.some((r) => blocked([start, result.route!.path[0]], r))
    )
      return { error: "blocked" }
    return result
  }
  // 手元では config.js のキーで直接、公開サイトではNetlifyの関数を通して検索します。
  const local =
    typeof CONFIG !== "undefined" && CONFIG.ORS_BASE && CONFIG.ORS_API_KEY
      ? { base: CONFIG.ORS_BASE, key: CONFIG.ORS_API_KEY }
      : undefined
  if (!local && import.meta.env.DEV) return { error: "config" }
  const request = async (): Promise<Result> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    try {
      const query = {
        coordinates: [geo(start), geo(end)],
        options: { avoid_polygons: avoidance(areas) },
      }
      const response = await fetch(
        local
          ? `${local.base.replace(/\/+$/, "")}/v2/directions/${mode}/geojson`
          : "/route-search",
        {
          method: "POST",
          headers: {
            ...(local ? { Authorization: local.key } : {}),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(local ? query : { mode, ...query }),
          signal: controller.signal,
          redirect: "error",
        },
      )
      if (response.status === 501) return { error: "config" }
      if (response.status === 429)
        return { error: "limit", route: saved?.route, cached: !!saved }
      if (response.status === 403 || response.status === 401)
        return { error: "denied" }
      const raw = await response.text()
      if (!response.ok) {
        if (/routable point|could not find point|\b2010\b/i.test(raw))
          return { error: "road" }
        if (/\b2009\b|route could not be found/i.test(raw))
          return { error: "blocked" }
        return { error: response.status === 400 ? "bad" : "service" }
      }
      const feature = JSON.parse(raw).features?.[0]
      const coords = feature?.geometry?.coordinates
      const { distance: meters, duration: seconds } =
        feature?.properties?.summary ?? {}
      if (
        feature?.geometry?.type !== "LineString" ||
        !Array.isArray(coords) ||
        coords.length < 2 ||
        ![meters, seconds].every((n) => Number.isFinite(n) && n >= 0)
      )
        return { error: "service" }
      if (meters > 150000) return { error: "distance" }
      const path: Point[] = coords.map(geo)
      if (!path.every(valid)) return { error: "service" }
      if (areas.some((r) => blocked([start, ...path, end], r)))
        return { error: "blocked" }
      const route = { path, meters, seconds }
      if (cache.size >= 100) cache.delete(cache.keys().next().value!)
      cache.set(id, { at: Date.now(), route })
      return { route }
    } catch (e) {
      if (controller.signal.aborted && mode === "foot-walking")
        return { error: "timeout" }
      return { error: e instanceof SyntaxError ? "service" : "network" }
    } finally {
      clearTimeout(timer)
    }
  }
  const task = request()
  pending.set(id, task)
  try {
    return await task
  } finally {
    pending.delete(id)
  }
}
