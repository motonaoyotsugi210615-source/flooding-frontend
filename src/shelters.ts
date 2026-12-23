import { distance } from "./routing"
import type { Point, Shelter } from "./routing"

// scripts/make-shelters.mjs が作るデータの形です。
type Row = {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  note?: string
}
export type FloodShelter = Row & Shelter
export type NearShelter = FloodShelter & { meters: number }
type Area = [number, number, string]

// 都県コードと、陸でとなり合う都県(データがある7都県だけ)。
const neighbours: Record<string, string[]> = {
  "08": ["09", "11", "12"], // 茨城
  "09": ["08", "10", "11"], // 栃木
  "10": ["09", "11"], // 群馬
  "11": ["08", "09", "10", "12", "13"], // 埼玉
  "12": ["08", "11", "13"], // 千葉
  "13": ["11", "12", "14"], // 東京
  "14": ["13"], // 神奈川
}
// 一番近い目印がこれより遠いときは、7都県の外とみなします。
const MAX_DISTANCE = 20000

// ここではまだ読み込みません。必要になったファイルだけを後で読み込みます。
const files = import.meta.glob<unknown>("../data/shelters/*.json", {
  import: "default",
})
function load<T>(name: string) {
  return files[`../data/shelters/${name}.json`]() as Promise<T>
}

export function findPrefecture(position: Point, areas: Area[]) {
  let code: string | undefined
  let best = MAX_DISTANCE
  for (const [lat, lng, areaCode] of areas) {
    const meters = distance(position, [lat, lng])
    if (meters < best) {
      best = meters
      code = areaCode
    }
  }
  return code
}

// 現在地の都県と、そのとなりの避難場所。7都県の外なら undefined です。
export async function loadShelters(position: Point) {
  const code = findPrefecture(position, await load<Area[]>("areas"))
  if (!code) return undefined
  const lists = await Promise.all(
    [code, ...neighbours[code]].map((item) => load<Row[]>(item)),
  )
  return lists
    .flat()
    .map((row): FloodShelter => ({ ...row, point: [row.lat, row.lng] }))
}

// 直線距離で近い順に3か所。
export function nearestShelters(
  start: Point,
  shelters: FloodShelter[],
): NearShelter[] {
  return shelters
    .map((item) => ({ ...item, meters: distance(start, item.point) }))
    .sort((a, b) => a.meters - b.meters)
    .slice(0, 3)
}

export function formatMeters(meters: number) {
  return meters < 1000
    ? `${Math.round(meters)} m`
    : `${(meters / 1000).toFixed(1)} km`
}
