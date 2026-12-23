import { useEffect, useRef, useState } from "react"
import { divIcon, latLngBounds, layerGroup, marker, polyline } from "leaflet"
import type { LeafletMouseEvent, Map as LeafletMap } from "leaflet"
import { routeMessage, searchRoute } from "./routing"
import type { Mode, Point, Result } from "./routing"
import { formatMeters } from "./shelters"
import type { Language } from "./i18n"

export type Plan = {
  id: string
  // 迎えに行くときだけ、途中で寄る子どもの場所。
  child?: { name: string; point: Point }
  shelter?: { id: string; name: string; address: string; point: Point }
}

// 迎えに行く経路(自分→子ども→避難所)、または避難所で会う経路だけを表示します。
export default function PlanRoute({
  map,
  plan,
  origin,
  ready,
  locating,
  areas,
  language,
  onStarted,
  onClose,
  closeLabel,
}: {
  map: LeafletMap
  plan: Plan
  origin: Point
  ready: boolean
  locating: boolean
  areas: Point[][]
  language: Language
  onStarted: (started: boolean) => void
  onClose: () => void
  closeLabel?: string
}) {
  const ja = language === "ja"
  const [tap, setTap] = useState<Point>()
  const [mode, setMode] = useState<Mode>("foot-walking")
  const [legs, setLegs] = useState<Result[]>()
  const turn = useRef(0)
  const start = tap ?? (ready ? origin : undefined)
  const lat = start?.[0]
  const lng = start?.[1]

  useEffect(() => {
    onStarted(true)
    return () => onStarted(false)
  }, [onStarted])

  // 場所が分からないときだけ、地図のタップで出発地を選べます。
  useEffect(() => {
    if (ready || locating || tap) return
    const pick = (event: LeafletMouseEvent) =>
      setTap([event.latlng.lat, event.latlng.lng])
    map.on("click", pick)
    return () => {
      map.off("click", pick)
    }
  }, [map, ready, locating, tap])

  // 「迎えに行く」などのボタンを押したあと、出発地が決まったら1回だけ検索します。
  useEffect(() => {
    if (lat === undefined || lng === undefined) return
    const mine = ++turn.current
    setLegs(undefined)
    async function search() {
      const from: Point = [lat!, lng!]
      const results: Result[] = []
      if (plan.child)
        results.push(
          await searchRoute(from, { id: `child-${plan.id}`, ...plan.child }, mode, areas),
        )
      if (plan.shelter && mine === turn.current)
        results.push(
          await searchRoute(plan.child?.point ?? from, plan.shelter, mode, areas),
        )
      if (mine === turn.current) setLegs(results)
    }
    search()
    return () => {
      turn.current++
    }
  }, [lat, lng, mode, plan, areas])

  useEffect(() => {
    const group = layerGroup().addTo(map)
    const points: Point[] = lat === undefined || lng === undefined ? [] : [[lat, lng]]
    const pin = (point: Point, text: string, title: string, className: string) => {
      points.push(point)
      marker(point, {
        title,
        interactive: false,
        zIndexOffset: 900,
        icon: divIcon({
          className: `near-shelter-icon ${className}`,
          html: `<span>${text}</span>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        }),
      }).addTo(group)
    }
    if (plan.child) pin(plan.child.point, ja ? "子" : "C", plan.child.name, "child-pin")
    if (plan.shelter) pin(plan.shelter.point, ja ? "避" : "S", plan.shelter.name, "")
    legs?.forEach((leg, index) => {
      if (!leg.route || leg.error) return
      polyline(leg.route.path, {
        color: plan.child && index === 0 ? "#c2570c" : "#0658ac",
        weight: 6,
        interactive: false,
      }).addTo(group)
      points.push(...leg.route.path)
    })
    if (points.length)
      map.fitBounds(latLngBounds(points), { padding: [50, 60], maxZoom: 16, animate: false })
    return () => {
      group.remove()
    }
  }, [map, plan, legs, lat, lng, ja])

  const names = [
    plan.child && (ja ? `${plan.child.name}さんを迎えに行く` : `Pick up ${plan.child.name}`),
    plan.shelter && (ja ? `${plan.shelter.name}へ避難` : `Go to ${plan.shelter.name}`),
  ].filter(Boolean)

  return (
    <section id="route-search" className="plan-route" aria-label={ja ? "避難の経路" : "Evacuation route"}>
      <ol>
        {names.map((name, index) => {
          const leg = legs?.[index]
          return (
            <li key={index}>
              <strong>{name}</strong>
              {leg?.route && !leg.error && (
                <span>
                  {formatMeters(leg.route.meters)}{" · "}
                  {ja ? `約${Math.ceil(leg.route.seconds / 60)}分` : `about ${Math.ceil(leg.route.seconds / 60)} min`}
                </span>
              )}
              {leg?.error && <span className="ors-error">{ja ? "経路を出せません。" : "No route. "}{leg.error !== "limit" && routeMessage(leg.error, ja)}</span>}
            </li>
          )
        })}
      </ol>
      {!start && (
        <p className="near-wait" role="status">
          {locating
            ? ja ? "現在地を調べています…" : "Finding your location…"
            : ja ? "現在地が分かりませんでした。下の地図をタップして、今いる場所を選んでください。" : "We couldn't find your location. Tap the map to choose where you are."}
        </p>
      )}
      {start && !legs && <p role="status">{ja ? "経路を調べています…" : "Finding a route…"}</p>}
      <div className="near-mode" role="group" aria-label={ja ? "移動方法" : "Travel mode"}>
        {(["foot-walking", "driving-car"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={value === mode} disabled={Boolean(start) && !legs} onClick={() => setMode(value)}>
            {value === "foot-walking" ? (ja ? "徒歩" : "Walk") : ja ? "車" : "Car"}
          </button>
        ))}
        <button type="button" onClick={onClose}>{closeLabel ?? (ja ? "ほかの避難所を見る" : "See other shelters")}</button>
      </div>
      <p className="ors-safety">
        {ja
          ? "浸水した場所には、徒歩でも車でも入らないでください。迎えに行けないときは119に電話してください。地図の浸水区域は見本で、実際の状況ではありません。"
          : "Never walk or drive through floodwater. If you can't reach your child, call 119. The flood zone here is a sample, not real conditions."}
      </p>
    </section>
  )
}
