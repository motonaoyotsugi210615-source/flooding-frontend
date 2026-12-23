import { useEffect, useState } from "react"
import {
  canvas,
  circleMarker,
  divIcon,
  latLngBounds,
  layerGroup,
  marker,
  point,
  polyline,
} from "leaflet"
import type { Map as LeafletMap } from "leaflet"
import { loadShelters } from "./shelters"
import type { FloodShelter, NearShelter } from "./shelters"
import type { Point } from "./routing"
import "./shelters.css"
import type { Language } from "./i18n"

// textContent を使うので、データの文字がHTMLとして動くことはありません。
function popupContent(shelter: FloodShelter, ja: boolean) {
  const box = document.createElement("div")
  const name = document.createElement("strong")
  name.textContent = shelter.name
  const address = document.createElement("div")
  address.textContent = shelter.address
  box.append(name, address)
  if (shelter.note) {
    const note = document.createElement("div")
    note.textContent = `${ja ? "備考：" : "Note: "}${shelter.note}`
    note.style.cssText = "margin-top:6px;color:#99310d;font-weight:600"
    box.append(note)
  }
  return box
}

// 番号どうしが重ならない位置を探します(順番に、少しずつずらします)。
const GAP = 40
const SHIFTS = [
  [0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1],
  [2, 0], [-2, 0],
].map(([x, y]) => point(x * GAP, y * GAP))

// 近い3か所を、番号つきの大きなマーカーで目立たせます。
export function NearestMarkers({
  map,
  shelters,
  language,
  fitFrom,
  firstNumber = 1,
}: {
  map: LeafletMap
  shelters: NearShelter[]
  language: Language
  // 指定すると、この地点と3か所がすべて見えるように地図を合わせます。
  fitFrom?: Point
  firstNumber?: number
}) {
  const ja = language === "ja"
  const [lat, lng] = fitFrom ?? []

  useEffect(() => {
    const group = layerGroup().addTo(map)
    const pins = shelters.map((shelter, index) => {
      // ずらしたときに、本当の場所とつなぐ線。
      const line = polyline([], {
        color: "#18794e",
        weight: 2,
        interactive: false,
      }).addTo(group)
      const pin = marker(shelter.point, {
        icon: divIcon({
          className: "near-shelter-icon",
          html: `<span>${index + firstNumber}</span>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        }),
        title: shelter.name,
        zIndexOffset: 900 - index,
      })
        .bindPopup(() => popupContent(shelter, ja), { maxWidth: 240 })
        .addTo(group)
      return { shelter, pin, line }
    })
    function arrange() {
      const placed: ReturnType<typeof point>[] = []
      for (const { shelter, pin, line } of pins) {
        const real = map.latLngToLayerPoint(shelter.point)
        const free = SHIFTS.map((shift) => real.add(shift)).find((spot) =>
          placed.every((other) => other.distanceTo(spot) >= GAP - 1),
        )
        const spot = free ?? real
        placed.push(spot)
        const position = spot === real ? shelter.point : map.layerPointToLatLng(spot)
        pin.setLatLng(position)
        line.setLatLngs([shelter.point, position])
      }
    }
    arrange()
    map.on("zoomend", arrange)
    return () => {
      map.off("zoomend", arrange)
      group.remove()
    }
  }, [map, shelters, ja, firstNumber])

  useEffect(() => {
    if (lat === undefined || lng === undefined || !shelters.length) return
    const bounds = latLngBounds([[lat, lng], ...shelters.map((s) => s.point)])
    // 端ぎりぎりはボタンなどに隠れるので、内側に入っているかで判断します。
    if (!map.getBounds().pad(-0.15).contains(bounds))
      map.fitBounds(bounds, { padding: [70, 90], maxZoom: 16, animate: false })
  }, [map, shelters, lat, lng])

  return null
}

// 緑の丸だけの層。まとめて隠せるように分けています。
const PANE = "flood-shelters"

export default function ShelterMarkers({
  map,
  latitude,
  longitude,
  language,
  onLoad,
  hidden = false,
}: {
  map: LeafletMap
  latitude: number
  longitude: number
  language: Language
  // 変わらない関数(useState の set など)を渡してください。
  onLoad: (shelters: FloodShelter[]) => void
  hidden?: boolean
}) {
  const ja = language === "ja"
  const [problem, setProblem] = useState<"outside" | "failed">()

  useEffect(() => {
    let cancelled = false
    const group = layerGroup().addTo(map)
    // 数千件あるので、1枚のキャンバスにまとめて描いて軽くします。
    const pane = map.getPane(PANE) ?? map.createPane(PANE)
    pane.style.zIndex = "401"
    const renderer = canvas({ tolerance: 8, pane: PANE })
    setProblem(undefined)
    onLoad([])
    loadShelters([latitude, longitude])
      .then((shelters) => {
        if (cancelled) return
        if (!shelters) {
          setProblem("outside")
          return
        }
        onLoad(shelters)
        for (const shelter of shelters) {
          circleMarker([shelter.lat, shelter.lng], {
            renderer,
            pane: PANE,
            radius: 7,
            weight: 2,
            color: "white",
            fillColor: "#18794e",
            fillOpacity: 1,
            // 避難所のタップで、経路検索の出発地が変わらないようにします。
            bubblingMouseEvents: false,
          })
            .bindPopup(() => popupContent(shelter, ja), { maxWidth: 240 })
            .addTo(group)
        }
      })
      .catch(() => {
        if (!cancelled) setProblem("failed")
      })
    return () => {
      cancelled = true
      group.remove()
      renderer.remove()
    }
  }, [map, latitude, longitude, ja, onLoad])

  useEffect(() => {
    const pane = map.getPane(PANE)
    if (pane) pane.style.display = hidden ? "none" : ""
  }, [map, hidden])

  if (!problem) return null
  return (
    <p role="status" style={{ margin: 0, padding: "10px 20px", fontSize: 13 }}>
      {problem === "outside"
        ? ja
          ? "現在地の近くには、表示できる避難場所データがありません（関東7都県のみ対応）。"
          : "No shelter data near your location (Kanto region only)."
        : ja
          ? "避難場所を読み込めませんでした。ページを再読み込みしてください。"
          : "Could not load shelters. Please reload the page."}
    </p>
  )
}
