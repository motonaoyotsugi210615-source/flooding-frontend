import { useEffect, useState } from "react"
import { CircleMarker, MapContainer, TileLayer, useMap } from "react-leaflet"
import type { Language } from "./i18n"

type Frame = { time: number, path: string }
type Radar = { host: string, frames: Frame[] }

function Center({ point }: { point: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.setView(point, 11)
  }, [point, map])
  return (
    <CircleMarker
      center={point}
      radius={8}
      pathOptions={{
        color: "#fff",
        weight: 3,
        fillColor: "#006bdd",
        fillOpacity: 1,
      }}
    />
  )
}

export default function RainMap({
  language,
  point,
}: {
  language: Language
  point?: [number, number]
}) {
  const ja = language === "ja"
  const [radar, setRadar] = useState<Radar>()
  const [selected, setSelected] = useState<number>()
  const [failed, setFailed] = useState(false)
  const [tileError, setTileError] = useState(false)
  const [baseError, setBaseError] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    async function refresh() {
      const timer = window.setTimeout(() => controller.abort(), 15000)
      try {
        const response = await fetch(
          "https://api.rainviewer.com/public/weather-maps.json",
          { cache: "no-store", signal: controller.signal },
        )
        if (!response.ok) throw Error()
        const { host, radar } = await response.json()
        const frames: Frame[] = radar.past.filter(
          (f: Frame) =>
            Number.isFinite(f.time) && f.time > 0 && typeof f.path === "string",
        )
        if (!frames.length || !host.startsWith("https://")) throw Error()
        if (active) {
          setRadar({ host, frames })
          setFailed(false)
          setTileError(false)
        }
      } catch {
        if (active) setFailed(true)
      } finally {
        clearTimeout(timer)
      }
    }
    refresh()
    const interval = window.setTimeout(() => setRetry((n) => n + 1), 300000)
    return () => {
      active = false
      controller.abort()
      clearTimeout(interval)
    }
  }, [retry])
  const frame =
    radar?.frames.find((f) => f.time === selected) ?? radar?.frames.at(-1)
  const stale =
    !!frame &&
    Date.now() - frame.time * 1000 > 30 * 60 * 1000 &&
    frame === radar?.frames.at(-1)
  const time = (f: Frame) =>
    new Date(f.time * 1000).toLocaleTimeString("en-GB", {
      timeZone: "Asia/Tokyo",
      hour: "2-digit",
      minute: "2-digit",
    })
  const error = failed || tileError || baseError
  return (
    <div className="rain-view">
      <div className="rain-status">
        <strong>{ja ? "雨雲レーダー" : "Rain radar"}</strong>
        <span role="status">
          {baseError
            ? ja
              ? "地図を取得できません"
              : "Map unavailable"
            : error
              ? ja
                ? "雨雲データ取得不可"
                : "Radar unavailable"
              : frame
                ? (stale ? (ja ? "更新遅延 · " : "Delayed · ") : "") +
                  new Date(frame.time * 1000).toLocaleDateString("ja-JP", {
                    month: "numeric",
                    day: "numeric",
                    timeZone: "Asia/Tokyo",
                  }) +
                  " " +
                  time(frame) +
                  " JST"
                : ja
                  ? "取得中…"
                  : "Loading…"}
        </span>
        {error && (
          <button
            onClick={() => {
              setBaseError(false)
              setTileError(false)
              setFailed(false)
              setRetry((n) => n + 1)
            }}
          >
            {ja ? "再試行" : "Retry"}
          </button>
        )}
      </div>
      <MapContainer
        center={point ?? [35.7068, 139.8683]}
        zoom={10}
        maxZoom={19}
        scrollWheelZoom={false}
        className="rain-canvas"
      >
        <TileLayer
          key={"base" + retry}
          maxZoom={19}
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          eventHandlers={{ tileerror: () => setBaseError(true) }}
        />
        {frame && radar && !error && (
          <TileLayer
            key={frame.time}
            maxNativeZoom={7}
            maxZoom={19}
            opacity={0.7}
            zIndex={350}
            url={radar.host + frame.path + "/256/{z}/{x}/{y}/2/1_1.png"}
            attribution='<a href="https://www.rainviewer.com/">RainViewer</a>'
            eventHandlers={{ tileerror: () => setTileError(true) }}
          />
        )}
        {point && <Center point={point} />}
      </MapContainer>
      {radar && !error && (
        <div className="rain-times">
          {radar.frames.slice(-6).map((f) => (
            <button
              key={f.time}
              aria-pressed={frame === f}
              onClick={() =>
                setSelected(f === radar.frames.at(-1) ? undefined : f.time)
              }
            >
              {time(f)}
            </button>
          ))}
        </div>
      )}
      <p className="rain-note">
        {ja
          ? "RainViewer の降雨観測です。洪水の危険度や警報は表示していません。"
          : "RainViewer precipitation observations. This layer does not show flood risk or warnings."}
      </p>
    </div>
  )
}
