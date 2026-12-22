/// <reference types="google.maps" />
import { useEffect, useRef, useState } from "react"
import { importLibrary, setOptions } from "@googlemaps/js-api-loader"
import { chooseRoute, intersects } from "./routeSelection"
import type { Point, FloodArea } from "./routeSelection"

const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
if (key) setOptions({ key, v: "weekly", region: "JP" })
type Target = "start" | "end" | "area" | "via"
export default function Evacuation({
  ja,
  point,
}: {
  ja: boolean
  point?: [number, number]
}) {
  const element = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<google.maps.Map>()
  const [start, setStart] = useState<Point>()
  const [end, setEnd] = useState<Point>()
  const [via, setVia] = useState<Point>()
  const [areas, setAreas] = useState<FloodArea[]>([])
  const [radius, setRadius] = useState(250)
  const [flood, setFlood] = useState(false)
  const [target, setTarget] = useState<Target>("start")
  const [route, setRoute] = useState<google.maps.routes.Route>()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const version = useRef(0)
  function reset() {
    version.current++
    setRoute(undefined)
    setError("")
    setBusy(false)
  }
  useEffect(() => {
    if (!key) return
    let active = true
    const fail = () => {
      if (active) setLoadError(true)
    }
    const win = window as Window & { gm_authFailure?: () => void }
    win.gm_authFailure = fail
    importLibrary("maps")
      .then(({ Map }) => {
        if (active && element.current)
          setMap(
            new Map(element.current, {
              center: { lat: 35.7068, lng: 139.8683 },
              zoom: 13,
              streetViewControl: false,
              mapTypeControl: false,
              clickableIcons: false,
            }),
          )
      })
      .catch(fail)
    return () => {
      active = false
      delete win.gm_authFailure
      version.current++
    }
  }, [])
  useEffect(() => {
    if (!map) return
    const click = map.addListener(
      "click",
      (event: google.maps.MapMouseEvent) => {
        if (!event.latLng) return
        reset()
        const p = event.latLng.toJSON()
        if (target === "start") {
          setStart(p)
          setTarget("end")
        }
        if (target === "end") {
          setEnd(p)
          if (flood) setTarget("area")
        }
        if (target === "area" && flood)
          setAreas((old) => [...old, { ...p, radius }])
        if (target === "via" && flood) setVia(p)
      },
    )
    return () => click.remove()
  }, [map, target, radius, flood])
  useEffect(() => {
    if (!map) return
    const overlays: Array<google.maps.Circle | google.maps.Marker | google.maps.Polyline> =
      []
    function marker(position: Point | undefined, label: string) {
      if (position)
        overlays.push(
          new google.maps.Marker({ position, map, label, clickable: false }),
        )
    }
    marker(start, "A")
    marker(end, "B")
    if (flood) {
      marker(via, "C")
      for (const area of areas)
        overlays.push(
          new google.maps.Circle({
            center: area,
            radius: area.radius,
            map,
            strokeColor: "#ba3017",
            fillColor: "#ef4f20",
            fillOpacity: 0.3,
            strokeWeight: 2,
            clickable: false,
          }),
        )
    }
    if (route?.path) {
      overlays.push(
        new google.maps.Polyline({
          map,
          path: route.path,
          strokeColor: flood ? "#6235b3" : "#005fd4",
          strokeWeight: 6,
        }),
      )
      const bounds = new google.maps.LatLngBounds()
      route.path.forEach((p) => bounds.extend(p))
      map.fitBounds(bounds, 55)
    }
    return () => overlays.forEach((o) => o.setMap(null))
  }, [map, start, end, via, areas, route, flood])
  async function calculate() {
    if (!start || !end || busy || !map || loadError || (flood && !areas.length))
      return
    reset()
    const token = version.current
    if (
      flood &&
      areas.some((a) => intersects([start], a) || intersects([end], a))
    ) {
      setError(
        ja
          ? "出発地または避難先が指定区域内です。経路は表示できません。"
          : "A selected endpoint is inside a marked area. No route shown.",
      )
      return
    }
    setBusy(true)
    try {
      const { Route } = await importLibrary("routes")
      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: start,
        destination: end,
        travelMode: "WALKING",
        language: ja ? "ja" : "en",
        polylineQuality: "HIGH_QUALITY",
        fields: [
          "path",
          "distanceMeters",
          "durationMillis",
          "warnings",
          "legs.steps.instructions",
        ],
      }
      const { routes } = await Route.computeRoutes(
        flood && via
          ? { ...request, intermediates: [{ location: via, via: true }] }
          : { ...request, computeAlternativeRoutes: true },
      )
      if (token !== version.current) return
      const best = chooseRoute(routes ?? [], start, end, areas, flood)
      if (best) setRoute(best)
      else
        setError(
          ja
            ? "条件を満たす徒歩経路がありません。自治体の避難情報をご確認ください。"
            : "No eligible walking route. Check local evacuation information.",
        )
    } catch {
      if (token === version.current)
        setError(ja ? "経路を取得できません。" : "Unable to retrieve routes.")
    } finally {
      if (token === version.current) setBusy(false)
    }
  }
  const controls: [Target, string][] = [
    ["start", ja ? "A 出発地" : "A Start"],
    ["end", ja ? "B 避難先" : "B Shelter"],
  ]
  if (flood)
    controls.push(["area", ja ? "浸水区域" : "Flood area"], [
      "via",
      ja ? "C 経由地（任意）" : "C Via (optional)",
    ])
  return (
    <section className="ops-panel evacuation">
      <h2>{ja ? "避難ルート" : "Evacuation routes"}</h2>
      <div className="ops-tabs">
        {[false, true].map((mode) => (
          <button
            key={String(mode)}
            aria-pressed={mode === flood}
            onClick={() => {
              reset()
              setFlood(mode)
              setTarget(
                !start ? "start" : !end ? "end" : mode ? "area" : "start",
              )
            }}
          >
            {mode ? (ja ? "浸水時" : "Flooding") : ja ? "平常時" : "Normal"}
          </button>
        ))}
      </div>
      <p>
        {ja
          ? "自治体が開設・利用可能と発表した避難先を確認し、地図上で出発地と避難先を選択してください。"
          : "Confirm an open, suitable shelter with the municipality. Select your start and shelter on the map."}
      </p>
      <p>
        {flood
          ? ja
            ? "浸水地点を地図上で指定してください。赤い円に触れる徒歩経路を除外します。迂回する場合は経由地も選択できます。"
            : "Mark flooded locations. Walking routes touching the red circles are excluded. Optionally select a detour point."
          : ja
            ? "Googleから取得した徒歩経路候補を距離順に比較します。"
            : "Compare Google’s walking route options by distance."}
      </p>
      <div className="ops-caution">
        {ja
          ? "浸水や通行止めは自動反映されません。経路の安全性は保証されません。徒歩経路には歩道や歩行者用通路がない場合があります。自治体の指示を優先してください。"
          : "Floods and closures are not automatically detected. Routes are not verified safe. Walking routes may lack sidewalks or pedestrian paths. Follow local authorities."}
      </div>
      {(!key || loadError) && (
        <p role="status">
          {ja
            ? "Google経路サービスが未設定または利用できないため、経路を表示できません。"
            : "Google routing is not configured or is unavailable. No route is displayed."}
        </p>
      )}
      {key && !loadError && (
        <>
          <div className="ops-tabs">
            {controls.map(([type, label]) => (
              <button
                key={type}
                aria-pressed={type === target}
                onClick={() => setTarget(type)}
              >
                {label}
              </button>
            ))}
          </div>
          {point && (
            <button
              onClick={() => {
                reset()
                const p = { lat: point[0], lng: point[1] }
                setStart(p)
                map?.panTo(p)
                setTarget("end")
              }}
            >
              {ja
                ? "取得した位置を出発地に設定"
                : "Use located position as start"}
            </button>
          )}
          {flood && (
            <div className="ops-tabs">
              <label>
                {ja ? "浸水半径 " : "Radius "}
                <select
                  value={radius}
                  onChange={(e) => setRadius(Number(e.target.value))}
                >
                  {[100, 250, 500, 1000, 2000].map((n) => (
                    <option key={n} value={n}>
                      {n} m
                    </option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => {
                  reset()
                  setAreas([])
                  setVia(undefined)
                }}
              >
                {ja ? "区域・経由地を消去" : "Clear areas and via"} (
                {areas.length})
              </button>
            </div>
          )}
          <div className="route-canvas" ref={element} />
          <button
            className="ops-primary"
            onClick={calculate}
            disabled={busy || !start || !end || (flood && !areas.length)}
          >
            {busy
              ? "…"
              : flood
                ? ja
                  ? "指定区域を避けて再検索"
                  : "Recalculate around marked areas"
                : ja
                  ? "最短の候補を検索"
                  : "Find shortest option"}
          </button>
          {error && <p role="alert">{error}</p>}
          {route && (
            <div aria-live="polite">
              <h3>
                {ja ? "徒歩経路候補" : "Walking option"} ·{" "}
                {route.distanceMeters} m{" "}
                {route.durationMillis
                  ? " · " +
                    Math.ceil(route.durationMillis / 60000) +
                    (ja ? "分" : " min")
                  : ""}
              </h3>
              {route.warnings?.map((w) => <p key={w}>{w}</p>)}
              <ol>
                {route.legs
                  ?.flatMap((l) => l.steps ?? [])
                  .map((step, i) => <li key={i}>{step.instructions}</li>)}
              </ol>
            </div>
          )}
        </>
      )}
      <a
        href="https://www.city.edogawa.tokyo.jp/e007/bosaianzen/bosai/kanrenmap/hazardmap/ikinaihinan.html"
        target="_blank"
        rel="noreferrer"
      >
        {ja
          ? "江戸川区の水害時の避難先"
          : "Edogawa flood evacuation information"}{" "}
        ↗
      </a>
    </section>
  )
}
