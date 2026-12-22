export type Point = { lat: number, lng: number }
export type FloodArea = Point & { radius: number }
export type Candidate = { distanceMeters?: number, path?: Point[] }

// Local tangent plane around the marked flood area. Check entire segments,
// including crossings where both endpoints lie outside the circle.
export function intersects(path: Point[], area: FloodArea) {
  const xy = (p: Point) => [
    (p.lng - area.lng) * 111320 * Math.cos((area.lat * Math.PI) / 180),
    (p.lat - area.lat) * 110574,
  ]
  let [x, y] = xy(path[0])
  for (const point of path) {
    const [u, v] = xy(point)
    const dx = u - x,
      dy = v - y
    const t = Math.max(
      0,
      Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy || 1)),
    )
    if (Math.hypot(x + t * dx, y + t * dy) <= area.radius) return true
    x = u
    y = v
  }
  return false
}

export function chooseRoute<T extends Candidate>(
  routes: T[],
  start: Point,
  end: Point,
  areas: FloodArea[],
  flood: boolean,
) {
  if (flood && !areas.length) return
  return routes
    .filter((route) => {
      if (
        !route.distanceMeters ||
        !Number.isFinite(route.distanceMeters) ||
        route.distanceMeters < 0 ||
        !route.path ||
        route.path.length < 2
      )
        return false
      if (
        !route.path.every(
          (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng),
        )
      )
        return false
      const line = [start, ...route.path, end]
      return !flood || !areas.some((area) => intersects(line, area))
    })
    .sort((a, b) => a.distanceMeters! - b.distanceMeters!)[0]
}
