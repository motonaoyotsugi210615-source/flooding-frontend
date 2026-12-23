import DemoModes from "./DemoModes"
import Watermark from "./Watermark"
import { useEffect, useMemo, useRef, useState } from "react"
import { divIcon, latLng, layerGroup, circleMarker, polyline } from "leaflet"
import { routeMessage, searchRoute } from "./routing"
import type { Mode, Result } from "./routing"
import "./routing.css"
import ShelterMarkers, { NearestMarkers } from "./ShelterMarkers"
import { formatMeters, nearestShelters } from "./shelters"
import { useCrowding } from "./useCrowding"
import { FamilyLink, KidHelp, ParentAlert } from "./FamilyHelp"
import { useFamilyHelp } from "./useFamilyHelp"
import PlanRoute from "./PlanRoute"
import type { Plan } from "./PlanRoute"
import type { FloodShelter, NearShelter } from "./shelters"
import type { Map as LeafletMap, LeafletMouseEvent } from "leaflet"
import "./leaflet.css"
import {
  Circle,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  ScaleControl,
  TileLayer,
  useMap,
} from "react-leaflet"
import type { ReactNode } from "react"
import AuthPage from "./AuthPage"
import {
  ApiError,
  loadAccountData,
  restoreSession,
  saveAccountData,
  signOut,
  updateAccountLocation,
  updateAccountProfile,
} from "./auth"
import type {
  Account,
  AccountData,
  AccountProfile,
  LocationConsent,
  RegisteredLocation,
} from "./auth"
import { readLanguage, saveLanguage, translate } from "./i18n"
import type { Language } from "./i18n"

type IconName = "shield" | "grid" | "map" | "route" | "users" | "book" | "download" | "settings" | "help" | "pin" | "chevron" | "arrow" | "bell" | "warning" | "check" | "plus" | "minus" | "locate" | "layers" | "close" | "clock" | "cloud" | "phone" | "external" | "wifi" | "search"
function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: IconName
  size?: number
  className?: string
}) {
  const paths: Record<IconName, ReactNode> = {
    shield: (
      <>
        <path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    map: (
      <>
        <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
        <path d="M9 3v15M15 6v15" />
      </>
    ),
    route: (
      <>
        <circle cx="6" cy="6" r="3" />
        <circle cx="18" cy="18" r="3" />
        <path d="M9 6h7a4 4 0 0 1 0 8H8a4 4 0 0 0-4 4h11" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2" />
      </>
    ),
    book: (
      <>
        <path d="M12 5v15M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2V4Z" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
      </>
    ),
    settings: (
      <>
        <path d="m10 3-1 3-3 1-3 3 2 3-1 3 3 3 3-1 3 2 3-1 1-3 3-1 1-4-3-2-1-3-4-1-3-2Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3h.01" />
      </>
    ),
    pin: (
      <>
        <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    chevron: <path d="m9 5 7 7-7 7" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    bell: (
      <>
        <path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3ZM10 21h4" />
      </>
    ),
    warning: (
      <>
        <path d="m12 3 10 18H2L12 3Z" />
        <path d="M12 9v5m0 3h.01" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    locate: (
      <>
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
      </>
    ),
    layers: (
      <>
        <path d="m12 3 10 6-10 6L2 9l10-6Zm-9 11 9 5 9-5M3 18l9 5 9-5" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    cloud: (
      <>
        <path d="M6 15a5 5 0 1 1 2-9 6 6 0 0 1 11 4 3 3 0 0 1-1 6H6" />
        <path d="m8 19-1 2m6-2-1 2m6-2-1 2" />
      </>
    ),
    phone: (
      <path d="m6 3 4 4-2 3c2 3 3 4 6 6l3-2 4 4-2 3C10 22 2 14 3 6l3-3Z" />
    ),
    external: (
      <>
        <path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7" />
      </>
    ),
    wifi: (
      <>
        <path d="M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0" />
        <circle cx="12" cy="20" r=".5" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

const navItems: { label: string; icon: IconName }[] = [
  { label: "Overview", icon: "grid" },
  { label: "Flood map", icon: "map" },
  { label: "Evacuation routes", icon: "route" },
  { label: "My family", icon: "users" },
  { label: "Flood preparedness", icon: "book" },
  { label: "Offline maps", icon: "download" },
]
type FamilyMember = {
  name: string
  identifier: string
  initials: string
  color: string
  location: string
  status: string
  time: string
  /** Latitude and longitude of the (demo) family member. */
  mapPosition?: [number, number]
}
const initialFamily: FamilyMember[] = [
  {
    name: "You",
    identifier: "@aoi.sato",
    initials: "AC",
    color: "blue",
    location: "At your current location",
    status: "Not checked in",
    time: "Just now",
  },
  {
    name: "Yuki Sato",
    identifier: "@yuki.sato",
    initials: "YS",
    color: "peach",
    location: "At home · 1.3 km away",
    mapPosition: [35.712, 139.878],
    status: "Safe",
    time: "5 min ago",
  },
  {
    name: "Hana Sato",
    identifier: "hana@example.jp",
    initials: "HS",
    color: "lavender",
    location: "Koiwa Daiichi Junior High · 1.9 km",
    mapPosition: [35.729, 139.884],
    status: "Safe",
    time: "12 min ago",
  },
  {
    name: "Kenji Sato",
    identifier: "@kenji.sato",
    initials: "KS",
    color: "blue",
    location: "Funabori Station · 3.8 km away",
    mapPosition: [35.684, 139.864],
    status: "Awaiting check-in",
    time: "28 min ago",
  },
]
const updates = [
  {
    icon: "warning" as IconName,
    color: "amber",
    title: "Flood warning for Edogawa Ward",
    description:
      "Low-lying areas near the Arakawa River may experience flooding.",
    source: "Japan Meteorological Agency",
    time: "8 min ago",
    tag: "Warning",
  },
  {
    icon: "route" as IconName,
    color: "blue",
    title: "Road closure near Funabori Bridge",
    description:
      "The riverside approach is closed. Use an alternate evacuation route.",
    source: "Edogawa City",
    time: "24 min ago",
    tag: "Road closure",
  },
  {
    icon: "cloud" as IconName,
    color: "mint",
    title: "Rainfall expected to ease this afternoon",
    description:
      "Light showers forecast after 3 PM. Continue to monitor conditions.",
    source: "Japan Meteorological Agency",
    time: "42 min ago",
    tag: "Weather",
  },
]

const japanDemoLocations = [
  "Edogawa, Tokyo",
  "Koto, Tokyo",
  "Katsushika, Tokyo",
]
const demoLocationCoordinates: Record<string, [number, number]> = {
  "Edogawa, Tokyo": [35.7068, 139.8683],
  "Koto, Tokyo": [35.673, 139.817],
  "Katsushika, Tokyo": [35.7434, 139.8473],
}

function formatCoordinates({ latitude, longitude }: RegisteredLocation) {
  return `${Math.abs(latitude).toFixed(4)}° ${latitude >= 0 ? "N" : "S"}, ${Math.abs(longitude).toFixed(4)}° ${longitude >= 0 ? "E" : "W"}`
}

type LatLngTuple = [number, number]
type LiveStatus = "idle" | "locating" | "failed"

type MapUserPosition = {
  latitude: number
  longitude: number
  accuracy?: number
  isDevice: boolean
}

// Illustrative overlays placed on real coordinates around Edogawa, Tokyo.
// The base map and shelters are real; the flood, traffic and family data are demo.
const demoFloodZone: LatLngTuple[] = [
  [35.745, 139.842],
  [35.745, 139.862],
  [35.72, 139.866],
  [35.7, 139.864],
  [35.68, 139.862],
  [35.655, 139.858],
  [35.64, 139.852],
  [35.64, 139.836],
  [35.66, 139.84],
  [35.69, 139.846],
  [35.72, 139.846],
]
const demoFloodWarningPoint: LatLngTuple = [35.716, 139.853]
const demoTrafficCongested: LatLngTuple[] = [
  [35.706, 139.842],
  [35.704, 139.86],
  [35.701, 139.88],
  [35.699, 139.9],
]
const demoTrafficClear: LatLngTuple[] = [
  [35.69, 139.85],
  [35.688, 139.87],
  [35.686, 139.89],
]
const routeAreas = [demoFloodZone]
const noShelters: NearShelter[] = []

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character]!,
  )
}

function formatDistance(meters: number, language: Language) {
  const value =
    meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`
  return language === "ja"
    ? `最寄りの避難所まで${value}`
    : `${value} to the nearest evacuation shelter`
}

function MapViewSync({ center }: { center: LatLngTuple }) {
  const map = useMap()
  const [latitude, longitude] = center
  useEffect(() => {
    map.setView([latitude, longitude], Math.max(map.getZoom(), 14))
  }, [map, latitude, longitude])
  return null
}

function FloodMap({
  large = false,
  route = false,
  family,
  onPlan,
  onStartEvacuation,
  language,
  locationLabel,
  userPosition,
  signedIn = false,
  liveStatus = "idle",
  plan,
  onPlanClose,
  planCloseLabel,
}: {
  large?: boolean
  route?: boolean
  family: FamilyMember[]
  onPlan?: () => void
  onStartEvacuation?: () => void
  language: Language
  locationLabel: string
  userPosition: MapUserPosition
  signedIn?: boolean
  liveStatus?: LiveStatus
  plan?: Plan
  onPlanClose?: () => void
  planCloseLabel?: string
}) {
  const t = (text: string) => translate(language, text)
  const [map, setMap] = useState<LeafletMap | null>(null)
  const [layers, setLayers] = useState(true)
  const [trafficView, setTrafficView] = useState(false)
  const [selected, setSelected] = useState(false)
  const [selectedFamily, setSelectedFamily] = useState<string | null>(null)
  const [radarFrames, setRadarFrames] = useState<Array<{ time: number; path: string }>>([])
  const [radarHost, setRadarHost] = useState("")
  const [radarFrame, setRadarFrame] = useState(0)
  const [radarVisible, setRadarVisible] = useState(!route)
  const [radarError, setRadarError] = useState(false)
  // 避難ルート画面では、地図が隠れないように雨雲を閉じた状態で始めます。
  useEffect(() => setRadarVisible(!route), [route])
  const selectedMember = family.find(
    (member) => member.identifier === selectedFamily,
  )
  const userLatLng: LatLngTuple = [userPosition.latitude, userPosition.longitude]
  const [shelters, setShelters] = useState<FloodShelter[]>([])
  // スタート後は、選んだ経路だけを地図に出します。
  const [started, setStarted] = useState(false)
  const nearShelters = useMemo(
    () =>
      nearestShelters([userPosition.latitude, userPosition.longitude], shelters),
    [shelters, userPosition.latitude, userPosition.longitude],
  )

  const youIcon = useMemo(
    () =>
      divIcon({
        className: "map-you-icon",
        html: `<span class="map-you-label">${
          userPosition.isDevice
            ? language === "ja" ? "現在地" : "Your location"
            : language === "ja" ? "デモ地点" : "Demo location"
        }</span><span class="map-you-dot"></span>`,
        iconSize: [96, 54],
        iconAnchor: [48, 41],
      }),
    [language, userPosition.isDevice],
  )
  const warningIcon = useMemo(
    () =>
      divIcon({
        className: "map-warning-icon",
        html: `<span class="map-warning-pin"><svg width="16" height="14" viewBox="-8 -7 16 14"><path d="m0-7 8 13H-8L0-7Z" fill="#d89838"/><path d="M0-2v4m0 2h.01" stroke="white" stroke-width="1.5"/></svg></span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    [],
  )

  useEffect(() => {
    let cancelled = false
    const loadRadar = async () => {
      try {
        const response = await fetch("https://api.rainviewer.com/public/weather-maps.json", {
          cache: "no-store",
        })
        if (!response.ok) throw new Error("Radar unavailable")
        const data = (await response.json()) as {
          host?: string
          radar?: {
            past?: Array<{ time: number; path: string }>
            nowcast?: Array<{ time: number; path: string }>
          }
        }
        if (cancelled) return
        const frames = [...(data.radar?.past ?? []), ...(data.radar?.nowcast ?? [])]
          .filter((frame) => frame.time && frame.path)
        if (!data.host || frames.length === 0) throw new Error("Radar frames unavailable")
        setRadarHost(data.host)
        setRadarFrames(frames)
        setRadarFrame(frames.length - 1)
        setRadarError(false)
      } catch {
        if (!cancelled) setRadarError(true)
      }
    }
    loadRadar()
    const refresh = window.setInterval(loadRadar, 5 * 60 * 1000)
    return () => {
      cancelled = true
      window.clearInterval(refresh)
    }
  }, [])

  function selectYou() {
    setSelected((value) => !value)
    setSelectedFamily(null)
  }

  return (
    <>
    {map && (
      <ShelterMarkers
        map={map}
        latitude={userPosition.latitude}
        longitude={userPosition.longitude}
        language={language}
        onLoad={setShelters}
        hidden={started}
      />
    )}
    {!route && map && (
      <NearestMarkers map={map} shelters={nearShelters} language={language} />
    )}
    {route && map && plan && (
      <PlanRoute
        key={plan.id}
        map={map}
        plan={plan}
        origin={userLatLng}
        ready={liveStatus === "idle"}
        locating={liveStatus === "locating"}
        areas={routeAreas}
        language={language}
        onStarted={setStarted}
        onClose={() => onPlanClose?.()}
        closeLabel={planCloseLabel}
      />
    )}
    {route && map && !plan && (
      <RouteSearch
        key={userLatLng.join(",")}
        map={map}
        origin={userLatLng}
        device={userPosition.isDevice}
        language={language}
        shelters={shelters}
        signedIn={signedIn}
        liveStatus={liveStatus}
        started={started}
        onStarted={setStarted}
      />
    )}
    <div className={`flood-map ${large ? "large-map" : ""}`}>
      <MapContainer
        ref={setMap}
        center={userLatLng}
        zoom={14}
        maxZoom={19}
        zoomControl={false}
        scrollWheelZoom={large}
        className="map-art leaflet-map"
        aria-label="Flood map showing your location, a demo flood warning area, family locations, and an evacuation shelter"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {radarVisible && !started && !radarError && radarHost && radarFrames[radarFrame] && (
          <TileLayer
            key={radarFrames[radarFrame].time}
            // RainViewer stops at z7. Leaflet scales those tiles over the street map.
            maxNativeZoom={7}
            maxZoom={19}
            attribution='<a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">Weather data by RainViewer</a>'
            url={`${radarHost}${radarFrames[radarFrame].path}/256/{z}/{x}/{y}/2/1_1.png`}
            opacity={0.72}
            zIndex={350}
          />
        )}
        <ScaleControl position="bottomright" imperial={false} />
        <MapViewSync center={userLatLng} />
        {layers && !started && (
          <>
            <Polygon
              positions={demoFloodZone}
              pathOptions={{
                color: "#e1a252",
                weight: 1.5,
                dashArray: "6 5",
                fillColor: "#f2c583",
                fillOpacity: 0.39,
              }}
            />
            <Marker
              position={demoFloodWarningPoint}
              icon={warningIcon}
              keyboard={false}
              interactive={false}
            />
          </>
        )}
        {trafficView && !started && (
          <>
            <Polyline
              positions={demoTrafficCongested}
              pathOptions={{ color: "#ef776f", weight: 4, dashArray: "7 7" }}
            />
            <Polyline
              positions={demoTrafficClear}
              pathOptions={{ color: "#1f80a9", weight: 4, dashArray: "7 7" }}
            />
          </>
        )}
        {userPosition.isDevice && userPosition.accuracy !== undefined && (
          <Circle
            center={userLatLng}
            radius={userPosition.accuracy}
            pathOptions={{
              color: "#438698",
              weight: 1,
              fillColor: "#6093a5",
              fillOpacity: 0.12,
            }}
            interactive={false}
          />
        )}
        <Marker
          position={userLatLng}
          icon={youIcon}
          title="View your location details"
          zIndexOffset={1000}
          eventHandlers={{ click: selectYou }}
        />
        {(started ? [] : family)
          .filter((member) => member.mapPosition)
          .map((member) => (
            <Marker
              key={member.identifier}
              position={member.mapPosition!}
              title={`${member.name}, ${member.location}, ${member.status}. View location details`}
              icon={divIcon({
                className: "family-map-marker",
                html: `<span class="family-map-pin ${
                  selectedFamily === member.identifier ? "selected" : ""
                }"><span class="avatar ${escapeHtml(member.color)}">${escapeHtml(
                  member.initials,
                )}${
                  member.status === "Safe"
                    ? '<span class="avatar-check">✓</span>'
                    : '<span class="map-awaiting-dot"></span>'
                }</span><span class="family-map-name">${escapeHtml(
                  member.name.split(" ")[0],
                )}</span></span>`,
                iconSize: [80, 65],
                iconAnchor: [40, 20],
              })}
              eventHandlers={{
                click: () => {
                  setSelected(false)
                  setSelectedFamily(
                    selectedFamily === member.identifier
                      ? null
                      : member.identifier,
                  )
                },
              }}
            />
          ))}
      </MapContainer>
      {radarError && radarVisible && <span className="radar-unavailable" role="status">{language === "ja" ? "雨雲レーダー取得不可" : "Radar unavailable"}</span>}
      {!radarError && !started && radarFrames.length > 0 && radarVisible && (
        <div className="radar-timeline" aria-label="RainViewer radar timeline">
          {radarFrames.map((frame, index) => {
            const label = new Date(frame.time * 1000).toLocaleTimeString(
              language === "ja" ? "ja-JP" : "en-US",
              { hour: "2-digit", minute: "2-digit", hour12: false },
            )
            return (
              <button
                key={frame.time}
                type="button"
                className={`radar-time ${index === radarFrame ? "active" : ""}`}
                onClick={() => setRadarFrame(index)}
                aria-pressed={index === radarFrame}
                aria-label={`Radar frame ${label}`}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}
      <div className="map-location">
        {t(locationLabel)}{" "}
        <span className="map-demo">{t("Demo flood data")}</span>
      </div>
      <div className="map-controls">
        <button aria-label="Zoom in" onClick={() => map?.zoomIn()}>
          <Icon name="plus" size={17} />
        </button>
        <button aria-label="Zoom out" onClick={() => map?.zoomOut()}>
          <Icon name="minus" size={17} />
        </button>
        <button
          aria-label="Center on your location"
          onClick={() => {
            map?.flyTo(userLatLng, 15, { duration: 0.6 })
            setSelected(true)
            setSelectedFamily(null)
          }}
        >
          <Icon name="locate" size={17} />
        </button>
      </div>
      {!started && <div className="map-layer-controls" aria-label={t("Map layers")}>
        <button
          type="button"
          aria-pressed={trafficView}
          className={trafficView ? "active" : ""}
          onClick={() => setTrafficView(!trafficView)}
        >
          {t("Traffic")}
        </button>
        <button
          type="button"
          aria-pressed={layers}
          className={layers ? "active" : ""}
          onClick={() => setLayers(!layers)}
        >
          {t("Flood")}
        </button>
        <button
          type="button"
          className={radarVisible ? "active" : ""}
          onClick={() => setRadarVisible((visible) => !visible)}
          aria-pressed={radarVisible}
        >
          {language === "ja" ? "雨雲" : "Rain"}
        </button>
      </div>}
      {selectedMember && (
        <div className="location-popup family-location-popup" role="status">
          <div className="family-popup-heading">
            <span className={`avatar ${selectedMember.color}`}>
              {selectedMember.initials}
            </span>
            <div>
              <strong>{selectedMember.name}</strong>
              <small>{selectedMember.identifier}</small>
              <span>{t("Demo family location")}</span>
            </div>
          </div>
          <span>{t(selectedMember.location)}</span>
          <span
            className={`member-status ${
              selectedMember.status === "Safe" ? "safe" : "waiting"
            }`}
          >
            {t(selectedMember.status)}
          </span>
          <small>{t("Last updated")} {selectedMember.time.toLowerCase()}</small>
          <button
            className="popup-close"
            onClick={() => setSelectedFamily(null)}
            aria-label="Close family location"
          >
            <Icon name="close" size={13} />
          </button>
        </div>
      )}
      {selected && (
        <div className="location-popup">
          <strong>
            {userPosition.isDevice
              ? t("Your current location")
              : language === "ja"
                ? "デモ現在地"
                : "Your demo location"}
          </strong>
          {userPosition.isDevice && userPosition.accuracy !== undefined && (
            <span>
              {language === "ja"
                ? `精度 ±${userPosition.accuracy} m`
                : `Accurate to ±${userPosition.accuracy} m`}
            </span>
          )}
          {nearShelters[0] && <span>{formatDistance(nearShelters[0].meters, language)}</span>}
          {onPlan && <button onClick={onPlan}>
            {t("View evacuation options")} <Icon name="arrow" size={14} />
          </button>}
          <button
            className="popup-close"
            onClick={() => setSelected(false)}
            aria-label="Close location"
          >
            <Icon name="close" size={13} />
          </button>
        </div>
      )}
      {!route && onStartEvacuation && (
        <button className="primary-button map-start-evacuation" onClick={onStartEvacuation}>
          {language === "ja" ? "経路検索" : "Find route"}
          <Icon name="arrow" size={15} />
        </button>
      )}
      {!started && <div className="map-legend">
        <span>
          <i className="legend-flood" /> {t("Flood warning")}
        </span>
        <span>
          <i className="legend-shelter" /> {t("Evacuation shelter")}
        </span>
        <span>
          <i className="legend-you" /> {userPosition.isDevice ? t("Your location") : language === "ja" ? "デモ地点" : "Demo location"}
        </span>
        {family.length > 0 && <span>
          <i className="legend-family" /> {t("Family")}
        </span>}
      </div>}
    </div>
    </>
  )
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
}) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current()
    }
    document.addEventListener("keydown", handler)
    const previous = document.activeElement as HTMLElement | null
    const dialog = document.querySelector<HTMLDivElement>(".modal")
    dialog?.focus()
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialog) return
      const elements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button, input, select, a[href], [tabindex="0"]',
        ),
      )
      const first = elements[0],
        last = elements[elements.length - 1]
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener("keydown", trap)
    return () => {
      document.removeEventListener("keydown", handler)
      document.removeEventListener("keydown", trap)
      previous?.focus()
    }
  }, [])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default function App() {
  // undefined while the saved session is being checked with the server.
  const [account, setAccount] = useState<Account | null | undefined>(undefined)
  const [language, setLanguage] = useState<Language>(readLanguage)
  useEffect(() => {
    document.title = "MizuAlert"
  }, [])
  useEffect(() => {
    let active = true
    restoreSession().then((restored) => {
      if (active) setAccount(restored)
    })
    return () => {
      active = false
    }
  }, [])
  const changeLanguage = (next: Language) => {
    setLanguage(next)
    saveLanguage(next)
  }
  // Apply the server's copy of the account, unless the user has since signed out.
  const applyServerAccount = (updated: Account) =>
    setAccount((current) => (current?.id === updated.id ? updated : current))
  const handleSyncError = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) setAccount(null)
    else console.error("Could not save account changes:", error)
  }
  if (account === undefined)
    return (
      <div className="app-loading" role="status">
        {translate(language, "Loading your account…")}
      </div>
    )
  if (!account)
    return (
      <AuthPage
        renderMap={(openDemo) => {
          const [latitude, longitude] = demoLocationCoordinates[japanDemoLocations[0]]
          return <FloodMap large family={[]} language={language} locationLabel={japanDemoLocations[0]}
            userPosition={{ latitude, longitude, isDevice: false }} onPlan={openDemo} />
        }}
        onAuthenticated={setAccount}
        renderIcon={(name) => <Icon name={name} />}
        language={language}
        onLanguageChange={changeLanguage}
      />
    )
  return (
    <Dashboard
      account={account}
      language={language}
      onLanguageChange={changeLanguage}
      onProfileChange={(profile) => {
        setAccount((current) => current && { ...current, profile })
        updateAccountProfile(account, profile)
          .then(applyServerAccount)
          .catch(handleSyncError)
      }}
      onLocationChange={(consent, location) => {
        setAccount(
          (current) =>
            current && {
              ...current,
              locationConsent: consent,
              location: location ?? current.location,
            },
        )
        updateAccountLocation(account, consent, location)
          .then(applyServerAccount)
          .catch(handleSyncError)
      }}
      onSessionExpired={() => setAccount(null)}
      onSignOut={() => {
        try {
          signOut()
        } finally {
          setAccount(null)
        }
      }}
    />
  )
}

function Dashboard({
  account,
  language,
  onLanguageChange,
  onProfileChange,
  onLocationChange,
  onSessionExpired,
  onSignOut,
}: {
  account: Account
  language: Language
  onLanguageChange: (language: Language) => void
  onProfileChange: (profile: AccountProfile) => void
  onLocationChange: (
    consent: LocationConsent,
    location?: RegisteredLocation,
  ) => void
  onSessionExpired: () => void
  onSignOut: () => void
}) {
  const t = (text: string) => translate(language, text)
  const initials = account.name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
  const [page, setPage] = useState("Overview")
  // Newly created accounts are asked to share their location on first load.
  const [modal, setModal] = useState<string | null>(() =>
    account.locationConsent === "pending" ? "location-permission" : null,
  )
  const [safe, setSafe] = useState(false)
  const [toast, setToast] = useState("")
  const [family, setFamily] = useState(() =>
    initialFamily.map((member, index) =>
      index === 0
        ? { ...member, initials, identifier: `@${account.username}` }
        : member,
    ),
  )
  const [invite, setInvite] = useState("")
  const [downloads, setDownloads] = useState<string[]>(() => {
    try {
      return JSON.parse(
        localStorage.getItem(`floodguard.offline.${account.id}`) || "[]",
      )
    } catch {
      return []
    }
  })
  const [savingArea, setSavingArea] = useState<string | null>(null)
  const registeredLocationLabel = account.location
    ? formatCoordinates(account.location)
    : null
  const [currentLocation, setCurrentLocation] = useState(
    registeredLocationLabel ?? japanDemoLocations[0],
  )
  const demoCoordinates =
    demoLocationCoordinates[currentLocation] ??
    demoLocationCoordinates[japanDemoLocations[0]]
  // 「今すぐ避難」で調べた現在地。この画面で使うだけで、アカウントには保存しません。
  const [live, setLive] = useState<{ position: MapUserPosition; chosen: string }>()
  const [liveStatus, setLiveStatus] = useState<LiveStatus>("idle")
  const livePosition =
    page === "Evacuation routes" && live?.chosen === currentLocation
      ? live.position
      : undefined
  const mapUserPosition: MapUserPosition = livePosition ?? (
    account.location && currentLocation === registeredLocationLabel
      ? {
          latitude: account.location.latitude,
          longitude: account.location.longitude,
          accuracy: account.location.accuracy,
          isDevice: true,
        }
      : {
          latitude: demoCoordinates[0],
          longitude: demoCoordinates[1],
          isDevice: false,
        })
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState("")
  const [stage, setStage] = useState("Before a flood")
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      return JSON.parse(
        localStorage.getItem(`floodguard.checks.${account.id}`) || "[]",
      )
    } catch {
      return []
    }
  })
  const [customItems, setCustomItems] = useState<Record<string, string[]>>(
    () => {
      try {
        return JSON.parse(
          localStorage.getItem(`floodguard.custom-checks.${account.id}`) ||
            "{}",
        )
      } catch {
        return {}
      }
    },
  )
  const [customDraft, setCustomDraft] = useState("")
  const [notifications, setNotifications] = useState(() => {
    try {
      return (
        localStorage.getItem(`mizualert.notifications.${account.id}`) ===
          "true" &&
        "Notification" in window &&
        Notification.permission === "granted"
      )
    } catch {
      return false
    }
  })
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermission | "unsupported">(() =>
      "Notification" in window ? Notification.permission : "unsupported",
    )
  const signedIn = account.id !== "demo"
  const [linking, setLinking] = useState(false)
  const familyHelp = useFamilyHelp(signedIn, linking)
  const alerts = familyHelp.state?.children.filter((child) => child.help) ?? []
  const [plan, setPlan] = useState<Plan>()
  // 子どもの知らせが届いたら、ほかのページやタブを見ていても気づけるようにします。
  const alertKey = alerts.map((child) => `${child.id}:${child.help!.createdAt}`).join()
  useEffect(() => {
    if (!alertKey) return
    window.scrollTo({ top: 0 })
    try {
      if ("Notification" in window && Notification.permission === "granted")
        new Notification("MizuAlert", {
          body: language === "ja" ? "お子さんが助けを求めています" : "Your child needs help",
        })
    } catch {
      // 通知が使えない端末でも、画面の知らせは出ます。
    }
  }, [alertKey])
  function followPlan(next: Plan) {
    evacuateNow()
    setPlan(next)
  }
  function evacuateNow() {
    setPlan(undefined)
    setModal(null)
    setLive(undefined)
    setPage("Evacuation routes")
    window.scrollTo({ top: 0 })
    if (!("geolocation" in navigator)) {
      setLiveStatus("failed")
      return
    }
    setLiveStatus("locating")
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLive({
          chosen: currentLocation,
          position: {
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: Math.round(coords.accuracy),
            isDevice: true,
          },
        })
        setLiveStatus("idle")
      },
      () => setLiveStatus("failed"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }
  const helpMode = account.profile !== "standard"
  function openRouteSearch() {
    setPlan(undefined)
    setLiveStatus("idle")
    setModal(null)
    setPage("Evacuation routes")
    requestAnimationFrame(() => document.getElementById("route-search")?.scrollIntoView({ block: "nearest" }))
  }
  const ja = language === "ja"
  const simplifiedMode =
    account.profile === "accessibility" ||
    account.profile === "senior" ||
    account.profile === "kids"
  const seniorMode =
    account.profile === "accessibility" || account.profile === "senior"
  const kidsMode = account.profile === "kids"
  const visibleNavItems =
    account.profile === "standard"
      ? navItems
      : navItems.filter(
          (item) =>
            !["Flood preparedness", "Offline maps"].includes(item.label) &&
            !(kidsMode && item.label === "Evacuation routes"),
        )
  useEffect(() => {
    // 保護者が選んだ経路だけは、キッズモードでも開けます。
    if (!plan && !visibleNavItems.some((item) => item.label === page)) {
      setPage("Overview")
    }
  }, [page, visibleNavItems, plan])
  const [distressActive, setDistressActive] = useState(false)
  const rainfallProfiles = [
    {
      level: "Light rain",
      rate: "15 mm/hr",
      impact: "Drainage keeps up for now, but low roads can still become slick.",
      risk: "Low",
      tone: "mint",
    },
    {
      level: "Moderate rain",
      rate: "42 mm/hr",
      impact: "Runoff rises quickly and slower routes may become harder to use.",
      risk: "Elevated",
      tone: "amber",
    },
    {
      level: "Heavy rain",
      rate: "78 mm/hr",
      impact: "Flooding risk escalates sharply; evacuation timing matters most.",
      risk: "Severe",
      tone: "rose",
    },
  ]
  const trafficOptions = [
    {
      name: "North embankment route",
      time: "12 min",
      traffic: "18% less traffic",
      note: "More reliable for wheelchairs and slower-moving groups.",
    },
    {
      name: "Komatsugawa connector",
      time: "15 min",
      traffic: "12% less traffic",
      note: "Good alternative if the riverside road is congested.",
    },
  ]
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(""), 4500)
      return () => clearTimeout(id)
    }
  }, [toast])
  useEffect(() => {
    localStorage.setItem(
      `floodguard.offline.${account.id}`,
      JSON.stringify(downloads),
    )
  }, [account.id, downloads])
  useEffect(() => {
    localStorage.setItem(
      `floodguard.checks.${account.id}`,
      JSON.stringify(checked),
    )
  }, [account.id, checked])
  useEffect(() => {
    localStorage.setItem(
      `floodguard.custom-checks.${account.id}`,
      JSON.stringify(customItems),
    )
  }, [account.id, customItems])
  useEffect(() => {
    try {
      localStorage.setItem(
        `mizualert.notifications.${account.id}`,
        String(notifications),
      )
    } catch {
      // Notification preference remains active for the current session.
    }
  }, [account.id, notifications])
  // Keep the checklist, offline areas and alert preference in sync with the
  // account on the server. The localStorage copies above let the dashboard show
  // something right away; the server's copy replaces them once it arrives, and
  // nothing is saved to the server until then so stale local data can't
  // overwrite it. The demo account stays local.
  const syncedData = useRef<string | null>(null)
  useEffect(() => {
    if (account.id === "demo") return
    let active = true
    loadAccountData()
      .then((data) => {
        if (!active) return
        const synced: AccountData = {
          downloads: data.downloads,
          checked: data.checked,
          customItems: data.customItems,
          notifications:
            data.notifications &&
            "Notification" in window &&
            Notification.permission === "granted",
        }
        syncedData.current = JSON.stringify(synced)
        setDownloads(synced.downloads)
        setChecked(synced.checked)
        setCustomItems(synced.customItems)
        setNotifications(synced.notifications)
      })
      .catch((error) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) onSessionExpired()
        else console.error("Could not load saved account data:", error)
      })
    return () => {
      active = false
    }
    // onSessionExpired is recreated on every render; reload only per account.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.id])
  useEffect(() => {
    if (account.id === "demo" || syncedData.current === null) return
    const data: AccountData = { downloads, checked, customItems, notifications }
    const serialized = JSON.stringify(data)
    if (serialized === syncedData.current) return
    const timer = window.setTimeout(() => {
      saveAccountData(data)
        .then(() => {
          syncedData.current = serialized
        })
        .catch((error) => {
          if (error instanceof ApiError && error.status === 401) onSessionExpired()
          else console.error("Could not save account data:", error)
        })
    }, 600)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.id, downloads, checked, customItems, notifications])
  useEffect(() => {
    if (
      !notifications ||
      notificationPermission !== "granted" ||
      !("Notification" in window)
    )
      return
    const alertKey = `mizualert.danger-alert.${account.id}`
    if (sessionStorage.getItem(alertKey)) return
    try {
      const notification = new Notification("MizuAlert demo · Simulated flood warning", {
        body: `Practice alert for ${currentLocation}. This is a simulation.`,
        tag: "mizualert-active-flood-warning",
      })
      notification.onclick = () => window.focus()
      sessionStorage.setItem(alertKey, "sent")
    } catch {
      setToast(
        "Your browser allowed notifications but could not display this demo alert.",
      )
    }
  }, [account.id, currentLocation, notificationPermission, notifications])
  async function toggleDangerNotifications() {
    if (notifications) {
      setNotifications(false)
      setToast("Automatic danger notifications are paused.")
      return
    }
    if (!("Notification" in window)) {
      setNotificationPermission("unsupported")
      setToast("Browser notifications are not supported on this device.")
      return
    }
    const permission = await Notification.requestPermission()
    setNotificationPermission(permission)
    if (permission === "granted") {
      sessionStorage.removeItem(`mizualert.danger-alert.${account.id}`)
      setNotifications(true)
      setToast("Automatic danger notifications are now enabled.")
    } else {
      setNotifications(false)
      setToast(
        permission === "denied"
          ? "Notifications are blocked. Enable them in your browser settings."
          : "Notification permission was not granted.",
      )
    }
  }
  function requestDeviceLocation() {
    if (!("geolocation" in navigator)) {
      setLocationError("Location services are not supported on this device.")
      return
    }
    if (!window.isSecureContext) {
      setLocationError(
        "Location sharing needs a secure connection (HTTPS or localhost).",
      )
      return
    }
    setLocating(true)
    setLocationError("")
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location: RegisteredLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: Math.round(position.coords.accuracy),
          capturedAt: new Date().toISOString(),
        }
        setLocating(false)
        try {
          onLocationChange("granted", location)
        } catch {
          setLocationError("We couldn't save your location. Please try again.")
          return
        }
        setCurrentLocation(formatCoordinates(location))
        setModal(null)
        setToast("Your location has been registered.")
      },
      (error) => {
        setLocating(false)
        if (error.code === error.PERMISSION_DENIED) {
          onLocationChange("denied")
          setModal(null)
          setToast(
            "Location access was blocked. You can enable it later in your browser settings.",
          )
        } else {
          setLocationError(
            error.code === error.TIMEOUT
              ? "Finding your location took too long. Please try again."
              : "Your location is unavailable right now. Please try again.",
          )
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }
  function skipLocationPrompt() {
    if (account.locationConsent === "pending") onLocationChange("skipped")
    setLocationError("")
    setModal(null)
  }
  function checkIn() {
    setSafe(!safe)
    setToast(
      safe
        ? (ja ? "安否確認を取り消しました。" : "Check-in cleared.")
        : (ja ? "練習ができました。実際の通知は送信されません。" : "Practice check-in complete. No message was sent."),
    )
  }
  function toggleDistressAlert() {
    const next = !distressActive
    setDistressActive(next)
    setToast(
      next
        ? (ja ? "訓練用の支援リクエストです。実際には送信されません。" : "Practice only. No assistance request was sent.")
        : (ja ? "練習を終了しました。" : "Practice request cleared."),
    )
  }
  const safeCount = family.filter((member, index) => index === 0 ? safe : member.status === "Safe").length
  const familyCard = (
    <section className="card family-card">
      <div className="card-header">
        <div className="section-title">
          <Icon name="users" size={19} />
          <h2>{t("My family")}</h2>
          <span className="count">{family.length}</span>
        </div>
        <button
          className="subtle-icon"
          aria-label="Invite a family member"
          onClick={() => setModal("invite")}
        >
          <Icon name="plus" size={20} />
        </button>
      </div>
      <div className="family-summary">
        <span className="status-dot" />
        {ja ? `${family.length}人中${safeCount}人の無事を確認` : `${safeCount} of ${family.length} members marked safe`}
      </div>
      <div className="family-list">
        {family.map((member, index) => (
          <div className="family-member" key={member.identifier}>
            <div className={`avatar ${member.color}`}>
              {member.initials}
              {(member.status === "Safe" || (index === 0 && safe)) && (
                <span className="avatar-check">
                  <Icon name="check" size={8} />
                </span>
              )}
            </div>
            <div className="member-info">
              <div className="member-name">
                {index === 0 ? account.name : member.name}
                {index === 0 && <span className="you-tag">{t("You")}</span>}
                <span className="member-time">{member.time}</span>
              </div>
              <span className="member-identifier">{member.identifier}</span>
              <p>{t(member.location)}</p>
              <span
                className={`member-status ${
                  member.status === "Safe" || (index === 0 && safe)
                    ? "safe"
                    : "waiting"
                }`}
              >
                {index === 0
                  ? safe
                    ? t("Marked safe")
                    : t("Not checked in")
                  : t(member.status)}
              </span>
            </div>
          </div>
        ))}
      </div>
      {!(simplifiedMode && page === "Overview") && <button
        className={`safe-button ${safe ? "checked-in" : ""}`}
        onClick={checkIn}
      >
        <Icon name="shield" size={18} />
        {safe ? t("You're marked safe") : t("Mark myself as safe")}
        {safe && <Icon name="check" size={17} />}
      </button>}
      {!kidsMode && <button
        className={`safe-button distress-button ${distressActive ? "checked-in" : ""}`}
        onClick={toggleDistressAlert}
      >
        <Icon name="warning" size={18} />
        {distressActive
          ? (ja ? "支援依頼の練習を終了" : "End practice request")
          : (ja ? "移動支援の依頼を練習" : "Practice requesting mobility support")}
      </button>}
      <p className="family-footnote">
        {ja ? "練習用です。通知や支援依頼は送信されません。" : "Practice only. No messages or help requests are sent."}
      </p>
    </section>
  )
  const preparationItems: Record<string, string[]> = {
    "Before a flood": [
      "Pack an emergency kit with water, food, and medication",
      "Save important documents in a waterproof bag",
      "Identify higher ground and local evacuation shelters",
      "Download your local map for offline access",
      "Agree on a family meeting point",
    ],
    "During a flood": [
      "Follow official local evacuation instructions",
      "Move to higher ground immediately when directed",
      "Never walk, swim, or drive through floodwater",
      "Stay away from electrical equipment and fallen power lines",
      "Check in with your family when it is safe to do so",
    ],
    "After a flood": [
      "Return home only when authorities say it is safe",
      "Avoid floodwater and damaged roads",
      "Photograph damage before cleaning up",
      "Discard food that has been in contact with floodwater",
      "Check on neighbors who may need assistance",
    ],
  }
  const visibleChecklistItems = [
    ...preparationItems[stage],
    ...(customItems[stage] || []),
  ]
  function addCustomChecklistItem() {
    const item = customDraft.trim()
    if (!item) return
    if (
      visibleChecklistItems.some(
        (existing) => existing.toLowerCase() === item.toLowerCase(),
      )
    ) {
      setToast("That checklist item is already included.")
      return
    }
    setCustomItems({
      ...customItems,
      [stage]: [...(customItems[stage] || []), item],
    })
    setCustomDraft("")
    setToast("Your checklist item was added.")
  }
  function saveOfflineArea(area: string) {
    setSavingArea(area)
    window.setTimeout(() => {
      setDownloads((current) =>
        current.includes(area) ? current : [...current, area],
      )
      setSavingArea(null)
      setToast(`${area} is ready for offline use on this device.`)
    }, 700)
  }
  const offlineContent = (
    <div className="offline-list">
      <div className="offline-summary">
        <div>
          <strong>{downloads.length} of 3 areas available offline</strong>
          <span>
            {account.id === "demo"
              ? "Saved in this browser for the demo account."
              : "Your saved areas are synced to your account."}
          </span>
        </div>
        <span>
          {downloads.reduce(
            (total, area) =>
              total +
              [24, 18, 32][
                ["Edogawa Ward", "Koto Ward", "Katsushika Ward"].indexOf(area)
              ],
            0,
          )}{" "}
          MB used
        </span>
      </div>
      {["Edogawa Ward", "Koto Ward", "Katsushika Ward"].map((area, i) => (
        <div className="offline-item" key={area}>
          <div className="offline-icon">
            <Icon name="map" size={24} />
          </div>
          <div>
            <h3>{area}</h3>
            <p>{[24, 18, 32][i]} MB · Roads, shelters & essential locations</p>
            {downloads.includes(area) && (
              <span className="download-status">
                <Icon name="check" size={13} /> Ready offline · Updated today
              </span>
            )}
          </div>
          <div className="offline-actions">
            <button
              className={
                downloads.includes(area) ? "outline-button" : "primary-button"
              }
              disabled={savingArea === area}
              onClick={() => saveOfflineArea(area)}
            >
              <Icon
                name={downloads.includes(area) ? "check" : "download"}
                size={16}
              />
              {savingArea === area
                ? "Saving…"
                : downloads.includes(area)
                  ? "Update map"
                  : "Save offline"}
            </button>
            {downloads.includes(area) && (
              <button
                className="remove-map-button"
                onClick={() => {
                  setDownloads(downloads.filter((saved) => saved !== area))
                  setToast(`${area} was removed from offline maps.`)
                }}
              >
                Remove
              </button>
            )}
          </div>
        </div>
      ))}
      <div className="info-note">
        <Icon name="help" size={18} />
        <p>
          Saved maps stay available in this browser after you close the app.
          They contain simulated roads and shelters and are not suitable for
          emergency navigation.
        </p>
      </div>
    </div>
  )
  return (
    <div className="app-shell" data-mode={seniorMode ? "senior" : account.profile}>
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault()
            setPage("Overview")
          }}
        >
          <Watermark />
        </a>
        <div className="workspace-label">{t("YOUR SAFETY COMPANION")}</div>
        <nav aria-label="Main navigation">
          {visibleNavItems.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${page === item.label ? "selected" : ""}`}
              onClick={() => setPage(item.label)}
            >
              <Icon name={item.icon} size={20} />
              {t(item.label)}

            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {!simplifiedMode && <div className="prepared-card">
            <span className="prepared-icon">
              <Icon name="shield" size={22} />
            </span>
            <h3>
              {ja ? "水害への備え" : "Household checklist"}
            </h3>
            <p>{ja ? "持ち出し品や家族の集合場所を確認しましょう。" : "Review your supplies and family meeting point."}</p>
            <button onClick={() => setPage("Flood preparedness")}>
              {ja ? "リストを確認" : "View checklist"} <Icon name="arrow" size={16} />
            </button>
          </div>}
          <button className="nav-item" onClick={() => setModal("settings")}>
            <Icon name="settings" size={19} />
            {t("Settings")}
          </button>
          <button className="nav-item" onClick={() => setModal("help")}>
            <Icon name="help" size={19} />
            {t("Help & resources")}
          </button>
          <div className="profile">
            <div className="avatar olive">{initials}</div>
            <div>
              <strong>{account.name}</strong>
              <span>@{account.username}</span>
            </div>
            <button
              className="subtle-icon"
              aria-label="Account settings"
              onClick={() => setModal("settings")}
            >
              <Icon name="chevron" size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            {t("Workspace")} <Icon name="chevron" size={13} />
            <span>{t(page)}</span>
          </div>
          <div className="topbar-right">
            <div className="language-switch" aria-label="Language selection">
              <button
                className={language === "en" ? "active" : ""}
                aria-pressed={language === "en"}
                onClick={() => onLanguageChange("en")}
              >
                EN
              </button>
              <button
                className={language === "ja" ? "active" : ""}
                aria-pressed={language === "ja"}
                onClick={() => onLanguageChange("ja")}
              >
                日本語
              </button>
            </div>
            <button
              className="location-control"
              onClick={() => setModal("location")}
            >
              <Icon name="pin" size={16} />
              {t(currentLocation)}
              <Icon name="chevron" size={12} />
            </button>
            <span className="topbar-divider" />
            <button
              className="notification-button"
              aria-label="View notifications"
              onClick={() => setModal("alerts")}
            >
              <Icon name="bell" size={20} />
              <i />
            </button>
            <button
              className="top-avatar avatar olive"
              aria-label="Open profile settings"
              onClick={() => setModal("settings")}
            >
              {initials}
            </button>
          </div>
        </header>
        <main>
          {account.id === "demo" && <section className="demo-bar">
            <strong>{ja ? "デモモード" : "Demo mode"}</strong>
            <DemoModes language={language} value={account.profile} onChange={(mode) => {
              if (mode === account.profile) return
              setPage("Overview")
              setToast("")
              onProfileChange(mode)
            }}/>
            <button className="exit-demo" onClick={onSignOut}>{ja ? "デモを終了" : "Exit demo"}</button>
          </section>}
          {alerts.map((child) => (
            <ParentAlert
              key={child.id}
              item={child}
              update={familyHelp.update}
              language={language}
              onPlan={(answer, shelter) => {
                const { latitude, longitude } = child.help!
                const target = shelter && {
                  id: shelter.id,
                  name: shelter.name,
                  address: shelter.address,
                  point: [shelter.lat, shelter.lng] as LatLngTuple,
                }
                if (answer === "pickup" && (latitude === null || longitude === null)) return
                followPlan({
                  id: `${child.id}-${answer}-${Date.now()}`,
                  child:
                    answer === "pickup"
                      ? { name: child.name, point: [latitude!, longitude!] }
                      : undefined,
                  shelter: target,
                })
              }}
            />
          ))}
          {signedIn && familyHelp.offline && Boolean(familyHelp.state?.children.length) && (
            <p className="parent-problem" role="alert">
              {ja ? "サーバーにつながりません。子どもからの知らせが届かないことがあります。" : "The server can't be reached. Alerts from your child may not arrive."}
            </p>
          )}
          {page === "Overview" && !kidsMode && (
            <button className="evacuate-now" onClick={evacuateNow}>
              <Icon name="route" size={28} />
              <span>
                <strong>{ja ? "今すぐ避難" : "Evacuate now"}</strong>
                <small>{ja ? "現在地から近い避難所を3か所出します" : "Show the 3 nearest shelters from where you are"}</small>
              </span>
              <Icon name="arrow" size={22} />
            </button>
          )}
          <div className="page-heading">
            <div>
              {page === "Overview" && (
                <div className="welcome-heading">
                  {language === "ja"
                    ? `${account.name}さん、ようこそ`
                    : `Welcome, ${account.name}`}
                </div>
              )}
              <h1>
                {page === "Overview"
                  ? simplifiedMode
                    ? account.profile === "kids"
                      ? (ja ? "かぞくに つたえよう" : "Tell your family you’re safe")
                      : (ja ? "防災メニュー" : "Safety overview")
                    : language === "ja" ? "防災ダッシュボード" : "Preparedness dashboard"
                  : page === "Flood map"
                    ? t("A clearer view of what’s nearby.")
                    : page === "Evacuation routes"
                      ? t("Find your way to safer ground.")
                      : page === "My family"
                        ? t("Together, even when you're apart.")
                        : page === "Flood preparedness"
                          ? t("Ready before the rain.")
                          : t("Stay connected. Even offline.")}
              </h1>
              <p>
                {page === "Overview"
                  ? simplifiedMode
                    ? account.profile === "kids"
                      ? familyHelp.state?.parents.length
                        ? (ja ? "こまったら「たすけを よぶ」を おしてね。おうちの ひとに しらせるよ。" : "If you need help, press Get help. It alerts your parent.")
                        : (ja ? "おとなと いっしょに れんしゅうしよう。ほんとうの れんらくは とどきません。" : "Practice with a grown-up. No messages will be sent.")
                      : (ja ? "訓練用の画面です。警報や家族の情報は架空です。" : "Practice only. Warnings and family updates are simulated.")
                    : language === "ja"
                      ? "警報と家族の安否は訓練用です。避難所は国土地理院の公開データです。"
                      : "Alerts and family updates are simulated. Shelters are public data."
                  : page === "My family"
                    ? t("A little reassurance for the people who matter most.")
                    : page === "Flood preparedness"
                      ? t(
                          "Small steps today make a big difference when it matters.",
                        )
                      : page === "Offline maps"
                        ? t(
                            "Keep essential locations within reach, wherever you are.",
                          )
                        : t(
                            "Know your surroundings and make an informed plan.",
                          )}
              </p>
            </div>
            <div className="live-status">
              <span className="live-dot" />
              {t("Demo mode")}
              <span className="last-update">{t("Illustrative data")}</span>
            </div>
          </div>
          {!kidsMode && (page === "Overview" ||
            page === "Flood map") && (
            <div className="warning-banner">
              <div className="warning-symbol">
                <Icon name="warning" size={23} />
              </div>
              <div>
                <h3>
                  {language === "ja" ? "洪水警報の例" : "Sample flood warning"}{" "}
                  <span className="warning-label">{language === "ja" ? "訓練" : "SIMULATION"}</span>
                </h3>
                <p>
                  {t(
                    "Rising water levels near the Arakawa River. Stay alert and avoid low-lying areas.",
                  )}
                </p>
              </div>
              <button onClick={() => setModal("warning")}>
                {t("View warning")} <Icon name="arrow" size={16} />
              </button>
              {!notifications && (
                <button
                  className="enable-alerts-button"
                  onClick={toggleDangerNotifications}
                >
                  <Icon name="bell" size={16} />
                  {ja ? "訓練用の通知をオン" : "Enable demo notifications"}
                </button>
              )}
            </div>
          )}
          {page === "Overview" && simplifiedMode && (
            <div className="simple-overview">
              <section className="simple-actions">
                <h2>{kidsMode ? (ja ? "やってみよう" : "Let’s practice") : (ja ? "よく使う操作" : "Quick actions")}</h2>
                <button className="check-action" onClick={checkIn} aria-pressed={safe}>
                  <Icon name={safe ? "check" : "shield"} size={26}/>
                  {safe ? (ja ? "安否確認ずみ・取り消す" : "Checked in · Undo") : kidsMode ? (ja ? "ぶじだよ" : "I’m safe") : t("Mark myself as safe")}
                </button>
                <button onClick={()=>setPage("My family")}><Icon name="users"/>{kidsMode && ja ? "かぞくを みる" : t("My family")}<Icon name="chevron"/></button>
                <button onClick={()=>setPage("Flood map")}><Icon name="map"/>{kidsMode && ja ? "ちずを みる" : t("Flood map")}<Icon name="chevron"/></button>
                {seniorMode && <button onClick={()=>setPage("Evacuation routes")}><Icon name="route"/>{t("Evacuation routes")}<Icon name="chevron"/></button>}
              </section>
              {familyCard}
            </div>
          )}
          {page === "Overview" && !simplifiedMode && (
            <>
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon amber">
                    <Icon name="warning" size={22} />
                  </div>
                  <div>
                    <span className="stat-label">
                      {t("Current risk level")}
                    </span>
                    <div className="stat-value">
                      {t("Moderate")}
                      <span className="risk-tag">{t("Stay alert")}</span>
                    </div>
                    <p>{t("Based on conditions near you")}</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon blue">
                    <Icon name="pin" size={22} />
                  </div>
                  <div>
                    <span className="stat-label">
                      {t("Nearest flood zone")}
                    </span>
                    <div className="stat-value">
                      1.3 <span className="value-unit">km away</span>
                    </div>
                    <p>Arakawa River · West of you</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon mint">
                    <Icon name="shield" size={23} />
                  </div>
                  <div>
                    <span className="stat-label">
                      {t("Nearest evacuation shelter")}
                    </span>
                    <div className="stat-value">
                      2.6 <span className="value-unit">km away</span>
                    </div>
                    <p>
                      Komatsugawa Sakura Hall{" "}
                      <span className="open-tag">Open</span>
                    </p>
                  </div>
                </div>
              </div>
              {!simplifiedMode && (
                <div className="support-grid">
                  <section className="card rainfall-card">
                    <div className="card-header">
                      <div className="section-title">
                        <Icon name="cloud" size={19} />
                        <h2>{t("Rain radar")}</h2>
                      </div>
                      <span className="live-pill">
                        {language === "ja" ? "訓練" : "DEMO"}
                      </span>
                    </div>
                    <div className="rainfall-summary">
                      <div>
                        <strong>78 mm/hr</strong>
                        <span>{t("Heavy rain")}</span>
                      </div>
                      <span className="risk-tag severe-risk">
                        {t("Severe")}
                      </span>
                    </div>
                    <div className="rainfall-list">
                      {rainfallProfiles.map((profile) => (
                        <div key={profile.level} className="rainfall-row">
                          <div>
                            <strong>{t(profile.level)}</strong>
                            <span>{profile.rate}</span>
                          </div>
                          <small className={`tone-${profile.tone}`}>
                            {t(profile.risk)}
                          </small>
                          <p>{t(profile.impact)}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section className="card traffic-card">
                    <div className="card-header">
                      <div className="section-title">
                        <Icon name="route" size={19} />
                        <h2>{t("Traffic information")}</h2>
                      </div>
                    </div>
                    <div className="traffic-list">
                      {trafficOptions.map((route) => (
                        <div key={route.name} className="traffic-row">
                          <strong>{t(route.name)}</strong>
                          <div>
                            <span>{route.time}</span>
                            <small>{route.traffic}</small>
                          </div>
                          <p>{t(route.note)}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}
              <div className="dashboard-grid">
                <section className="card map-card">
                  <div className="card-header">
                    <div className="section-title">
                      <Icon name="map" size={19} />
                      <h2>{t("Flood activity near you")}</h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setPage("Flood map")}
                    >
                      {t("Explore map")} <Icon name="external" size={14} />
                    </button>
                  </div>
                  <FloodMap
                    family={family}
                    language={language}
                    locationLabel={currentLocation}
                    userPosition={mapUserPosition}
                    onPlan={openRouteSearch}
                    onStartEvacuation={openRouteSearch}
                  />
                  <div className="map-footer">
                    <div>
                      <span className="route-mini-icon">
                        <Icon name="route" size={20} />
                      </span>
                      <div>
                        <strong>{t("A safer route, when you need it.")}</strong>
                        <p>{t("Find your nearest shelter and plan ahead.")}</p>
                      </div>
                    </div>
                    <button
                      className="outline-button"
                      onClick={openRouteSearch}
                    >
                      {t("Plan evacuation")} <Icon name="arrow" size={15} />
                    </button>
                  </div>
                </section>
                {familyCard}
              </div>
              <div className="bottom-grid">
                <section className="card updates-card">
                  <div className="card-header">
                    <div className="section-title">
                      <Icon name="clock" size={18} />
                      <h2>{t("Latest updates")}</h2>
                      <span className="live-pill">
                        <span className="live-dot" />
                        DEMO
                      </span>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setModal("alerts")}
                    >
                      {t("View all")} <Icon name="arrow" size={14} />
                    </button>
                  </div>
                  <div className="updates-list">
                    {updates.slice(0, 2).map((update) => (
                      <button
                        className="update-row"
                        key={update.title}
                        onClick={() =>
                          setModal(
                            update.color === "amber" ? "warning" : "closure",
                          )
                        }
                      >
                        <span className={`update-icon ${update.color}`}>
                          <Icon name={update.icon} size={18} />
                        </span>
                        <span className="update-text">
                          <strong>{t(update.title)}</strong>
                          <span>{t(update.description)}</span>
                          <small>
                            {t(update.source)}
                            <i />
                            {update.time}
                          </small>
                        </span>
                        <Icon name="chevron" size={16} />
                      </button>
                    ))}
                  </div>
                </section>
                <section className="card essentials-card">
                  <div className="card-header">
                    <div className="section-title">
                      <Icon name="book" size={18} />
                      <h2>{t("A little more peace of mind")}</h2>
                    </div>
                  </div>
                  <button
                    className="essential-row"
                    onClick={() => setPage("Flood preparedness")}
                  >
                    <span className="essential-icon mint">
                      <Icon name="book" size={21} />
                    </span>
                    <span>
                      <strong>{t("Be flood ready")}</strong>
                      <small>
                        {t("What to do before, during & after a flood")}
                      </small>
                    </span>
                    <Icon name="arrow" size={17} />
                  </button>
                  <button
                    className="essential-row"
                    onClick={() => setPage("Offline maps")}
                  >
                    <span className="essential-icon blue">
                      <Icon name="download" size={21} />
                    </span>
                    <span>
                      <strong>{t("Your map. Even offline.")}</strong>
                      <small>
                        {t("Download your area for when connection drops")}
                      </small>
                    </span>
                    <Icon name="arrow" size={17} />
                  </button>
                </section>
              </div>
            </>
          )}
          {(page === "Flood map" || page === "Evacuation routes") && (
            <section className="card expanded-map">
              <div className="card-header">
                <div className="section-title">
                  <Icon name={page === "Flood map" ? "map" : "route"} />
                  <h2>
                    {page === "Flood map"
                      ? t("Tokyo flood activity")
                      : t("Evacuation route preview")}
                  </h2>
                </div>
                {!kidsMode && page !== "Evacuation routes" && <button className="primary-button" onClick={openRouteSearch}>
                  {t("Plan evacuation")} <Icon name="arrow" size={16} />
                </button>}
              </div>
              <FloodMap
                large
                family={family}
                language={language}
                locationLabel={livePosition ? (ja ? "現在地" : "Your location") : currentLocation}
                userPosition={mapUserPosition}
                liveStatus={liveStatus}
                route={page === "Evacuation routes"}
                signedIn={signedIn}
                plan={plan}
                onPlanClose={() => setPlan(undefined)}
                planCloseLabel={kidsMode ? (ja ? "もどる" : "Back") : undefined}
                onPlan={kidsMode ? undefined : openRouteSearch}
                onStartEvacuation={kidsMode ? undefined : openRouteSearch}
              />
              {page === "Flood map" && <div className="info-note">
                <Icon name="help" />
                <p>{t("This is an illustrative map, not live flood or routing data. Follow local authorities and never enter a flooded road.")}</p>
              </div>}
            </section>
          )}
          {page === "My family" && (
            <div className="family-page">
              {familyCard}
              <FamilyLink
                state={familyHelp.state}
                update={familyHelp.update}
                offline={familyHelp.offline}
                signedIn={signedIn}
                kids={kidsMode}
                language={language}
                onLinking={setLinking}
              />
              <section className="card family-info">
                <div className="large-symbol">
                  <Icon name="users" size={32} />
                </div>
                <h2>{t("Your circle of reassurance.")}</h2>
                <p>
                  Keep your loved ones in the loop with a quick safe check-in.
                  Invite someone to grow your family circle.
                </p>
                <button
                  className="primary-button"
                  onClick={() => setModal("invite")}
                >
                  <Icon name="plus" size={17} />
                  Invite a family member
                </button>
                <div className="info-note">
                  <Icon name="shield" size={18} />
                  <p>
                    {ja
                      ? "上の家族の一覧は見本です。実際に場所が届くのは、「子どもとつなぐ」でつないだ保護者だけです。"
                      : "The family list above is a sample. Real locations are only shared with a parent linked under “Link my child”."}
                  </p>
                </div>
              </section>
            </div>
          )}
          {page === "Flood preparedness" && (
            <section className="card preparation-card">
              <div className="card-header">
                <div className="section-title">
                  <Icon name="book" />
                  <h2>{t("Your flood-ready checklist")}</h2>
                </div>
                <span className="checklist-count">
                  {checked.length} steps completed
                </span>
              </div>
              <div className="stage-tabs">
                {Object.keys(preparationItems).map((s) => (
                  <button
                    className={stage === s ? "active" : ""}
                    key={s}
                    onClick={() => setStage(s)}
                  >
                    {t(s)}
                  </button>
                ))}
              </div>
              <p className="preparation-intro">
                {stage === "Before a flood"
                  ? "Prepare the essentials now so you can focus on staying safe later."
                  : stage === "During a flood"
                    ? "Your safety comes first. Follow official alerts and act early."
                    : "Take your time. Returning safely is more important than returning quickly."}
              </p>
              <form
                className="custom-checklist-form"
                onSubmit={(event) => {
                  event.preventDefault()
                  addCustomChecklistItem()
                }}
              >
                <div>
                  <label htmlFor="custom-checklist-item">
                    Add your own step
                  </label>
                  <span>
                    It will be saved under “{t(stage)}” for this account.
                  </span>
                </div>
                <input
                  id="custom-checklist-item"
                  className="text-input"
                  value={customDraft}
                  onChange={(event) => setCustomDraft(event.target.value)}
                  placeholder="e.g. Put pet carrier near the front door"
                  maxLength={100}
                  required
                />
                <button className="primary-button" type="submit">
                  <Icon name="plus" size={17} />
                  Add step
                </button>
              </form>
              <div className="checklist">
                {visibleChecklistItems.map((item) => {
                  const isCustom = (customItems[stage] || []).includes(item)
                  return (
                    <label
                      key={item}
                      className={checked.includes(item) ? "complete" : ""}
                    >
                      <input
                        type="checkbox"
                        checked={checked.includes(item)}
                        onChange={() =>
                          setChecked(
                            checked.includes(item)
                              ? checked.filter((i) => i !== item)
                              : [...checked, item],
                          )
                        }
                      />
                      <span>{t(item)}</span>
                      {isCustom && (
                        <>
                          <span className="custom-tag">YOUR STEP</span>
                          <button
                            type="button"
                            className="remove-checklist-item"
                            aria-label={`Remove ${item}`}
                            onClick={(event) => {
                              event.preventDefault()
                              setCustomItems({
                                ...customItems,
                                [stage]: (customItems[stage] || []).filter(
                                  (existing) => existing !== item,
                                ),
                              })
                              setChecked(
                                checked.filter((existing) => existing !== item),
                              )
                            }}
                          >
                            <Icon name="close" size={14} />
                          </button>
                        </>
                      )}
                    </label>
                  )
                })}
              </div>
              <div className="info-note">
                <Icon name="warning" size={20} />
                <p>
                  {language === "ja"
                    ? "緊急時は、火事・救急は119番、警察は110番へ。自治体からの避難情報に従ってください。"
                    : "In an immediate emergency in Japan, call 119 for fire or ambulance, or 110 for police. Always follow local evacuation instructions."}
                </p>
              </div>
            </section>
          )}
          {page === "Offline maps" && (
            <section className="card offline-card">
              <div className="card-header">
                <div className="section-title">
                  <Icon name="download" />
                  <h2>{t("Your saved areas")}</h2>
                </div>
                <span className="checklist-count">
                  {downloads.length} areas saved
                </span>
              </div>
              {offlineContent}
            </section>
          )}
          <footer className="page-footer">
            <span>
              <Icon name="shield" size={14} />{" "}
              {t("Prepared together. Safer together.")}
            </span>
            <span>
              {t("Demo experience · Not for emergency navigation")}{" "}
              <span className="footer-dot">·</span>{" "}
              <button onClick={() => setModal("help")}>
                {t("Emergency resources")} <Icon name="external" size={12} />
              </button>
            </span>
          </footer>
          {helpMode && (
            <button className="call-help" onClick={() => setModal("sos")}>
              <Icon name="phone" size={34} />
              {kidsMode ? (ja ? "たすけを よぶ" : "Get help") : ja ? "助けをよぶ" : "Call for help"}
            </button>
          )}
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <span>
            <Icon name="check" size={18} />
          </span>
          {toast}
          <button onClick={() => setToast("")} aria-label="Dismiss message">
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {modal && (
        <Modal
          title={
            modal === "location-permission"
              ? t("Share your location?")
              : modal === "invite"
                ? t("Bring your family together")
                : modal === "warning"
                  ? language === "ja" ? "洪水警報の例" : "Sample flood warning"
                  : modal === "alerts"
                    ? t("Your latest updates")
                    : modal === "settings"
                      ? t("Your preferences")
                      : modal === "sos"
                        ? kidsMode ? (ja ? "たすけを よぶ" : "Get help") : ja ? "助けをよぶ" : "Call for help"
                      : modal === "help"
                        ? t("Help & emergency resources")
                        : modal === "location"
                          ? t("Your location")
                          : modal === "weather"
                            ? t("Weather outlook")
                            : language === "ja"
                              ? "船堀橋付近の通行止め"
                              : "Funabori Bridge road closure"
          }
          subtitle={
            modal === "invite"
                ? t("Add a loved one to your demo family circle.")
                : undefined
          }
          onClose={() => {
            if (modal === "location-permission") {
              skipLocationPrompt()
              return
            }
            setModal(null)
          }}
        >
          {modal === "invite" && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const identifier = invite.trim().toLowerCase()
                const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)
                const username = identifier.replace(/^@/, "")
                const isUsername = /^[a-z0-9][a-z0-9._-]{2,23}$/.test(username)
                if (!isEmail && !isUsername) {
                  setToast("Enter a valid email address or username.")
                  return
                }
                const normalizedIdentifier = isEmail
                  ? identifier
                  : `@${username}`
                if (
                  family.some(
                    (member) =>
                      member.identifier.toLowerCase() === normalizedIdentifier,
                  )
                ) {
                  setToast("That family member is already in your circle.")
                  return
                }
                const displayName = isEmail
                  ? identifier
                      .split("@")[0]
                      .split(/[._-]/)
                      .map(
                        (part) => part.charAt(0).toUpperCase() + part.slice(1),
                      )
                      .join(" ")
                  : username
                      .split(/[._-]/)
                      .map(
                        (part) => part.charAt(0).toUpperCase() + part.slice(1),
                      )
                      .join(" ")
                setFamily([
                  ...family,
                  {
                    name: displayName,
                    identifier: normalizedIdentifier,
                    initials: displayName
                      .split(" ")
                      .map((s) => s[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase(),
                    color: "lavender",
                    location: "Location not shared",
                    status: "Awaiting check-in",
                    time: "Just added",
                  },
                ])
                setInvite("")
                setModal(null)
                setToast(
                  "Family member added to your demo circle. No invitation was sent.",
                )
              }}
            >
              <label className="form-label" htmlFor="family-identifier">
                Email or username
              </label>
              <input
                className="text-input"
                id="family-identifier"
                value={invite}
                onChange={(e) => setInvite(e.target.value)}
                placeholder={
                  language === "ja"
                    ? "例：@aoi.sato または aoi@example.jp"
                    : "e.g. @aoi.sato or aoi@example.jp"
                }
                required
                maxLength={254}
              />
              <div className="info-note">
                <Icon name="users" size={18} />
                <p>
                  Use the email address or username they chose when creating
                  their account. Demo members are added locally; no invitation
                  is sent.
                </p>
              </div>
              <button className="primary-button full-width" type="submit">
                <Icon name="plus" size={17} />
                {t("Add to family circle")}
              </button>
            </form>
          )}
          {modal === "warning" && (
            <>
              <div className="detail-badge amber">
                <Icon name="warning" size={18} />
                DEMO · FLOOD WARNING
              </div>
              <h3 className="detail-title">Edogawa, Tokyo · Arakawa River</h3>
              <p className="detail-copy">
                This sample warning shows how an alert would appear. Rising
                water levels may affect low-lying areas near the Arakawa River,
                including Koiwa and Komatsugawa.
              </p>
              <div className="warning-details">
                <div>
                  <span>Distance from demo location</span>
                  <strong>1.3 km west</strong>
                </div>
                <div>
                  <span>Sample source</span>
                  <strong>Japan Meteorological Agency</strong>
                </div>
                <div>
                  <span>Recommended action</span>
                  <strong>
                    Stay alert and prepare to move to higher ground
                  </strong>
                </div>
              </div>
              <div className="info-note warning-note">
                <Icon name="warning" size={20} />
                <p>
                  This is not an active official warning. Check the Japan
                  Meteorological Agency and your local government for current
                  information.
                </p>
              </div>
              <button
                className="primary-button full-width"
                onClick={openRouteSearch}
              >
                {t("Explore evacuation options")}
                <Icon name="arrow" size={16} />
              </button>
            </>
          )}
          {modal === "alerts" && (
            <>
              <div className="info-note">
                <Icon name="help" size={18} />
                <p>
                  All updates below are illustrative. A live alert feed has not
                  been connected.
                </p>
              </div>
              {updates.map((update) => (
                <button
                  className="update-row modal-update"
                  key={update.title}
                  onClick={() =>
                    setModal(
                      update.color === "amber"
                        ? "warning"
                        : update.color === "blue"
                          ? "closure"
                          : "weather",
                    )
                  }
                >
                  <span className={`update-icon ${update.color}`}>
                    <Icon name={update.icon} size={19} />
                  </span>
                  <span className="update-text">
                    <strong>{t(update.title)}</strong>
                    <span>{t(update.description)}</span>
                    <small>
                      {t(update.source)} · {update.time}
                    </small>
                  </span>
                  <Icon name="chevron" size={16} />
                </button>
              ))}
            </>
          )}
          {modal === "weather" && (
            <>
              <div className="detail-badge mint">
                <Icon name="cloud" size={18} />
                DEMO · WEATHER OUTLOOK
              </div>
              <h3 className="detail-title">Rainfall expected to ease</h3>
              <p className="detail-copy">
                This sample forecast shows light showers easing after 3 PM.
                Flooding can continue even after the rain stops. Continue to
                monitor official conditions and avoid flooded areas.
              </p>
              <div className="info-note">
                <Icon name="help" size={18} />
                <p>
                  This is not a current forecast. Visit the Japan Meteorological
                  Agency for verified weather information.
                </p>
              </div>
              <a
                className="resource-link"
                href="https://www.jma.go.jp/jma/indexe.html"
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  <strong>
                    {language === "ja"
                      ? "公式の気象情報を確認"
                      : "Check the official forecast"}
                  </strong>
                  <small>Japan Meteorological Agency</small>
                </span>
                <Icon name="external" size={18} />
              </a>
            </>
          )}
          {modal === "closure" && (
            <>
              <div className="detail-badge blue">
                <Icon name="route" size={18} />
                DEMO · ROAD CLOSURE
              </div>
              <h3 className="detail-title">
                {language === "ja" ? "船堀橋付近" : "Funabori Bridge"}
              </h3>
              <p className="detail-copy">
                Sample closure on the riverside approach near Funabori Bridge
                due to high water. Consider alternate routes and check official
                road information before traveling.
              </p>
              <div className="info-note">
                <Icon name="help" size={18} />
                <p>
                  This is illustrative road data, not a verified current
                  closure.
                </p>
              </div>
              <button
                className="primary-button full-width"
                onClick={openRouteSearch}
              >
                View route options
                <Icon name="arrow" size={16} />
              </button>
            </>
          )}
          {modal === "settings" && (
            <>
              <div className="settings-profile">
                <div className="avatar olive">{initials}</div>
                <div>
                  <strong>{account.name}</strong>
                  <p>
                    @{account.username} · {account.email}
                  </p>
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <strong>Automatic danger notifications</strong>
                  <p>
                    {notificationPermission === "granted"
                      ? "MizuAlert will send a browser notification when a simulated danger warning becomes active."
                      : notificationPermission === "denied"
                        ? "Blocked by your browser. Update notification permission in browser settings."
                        : notificationPermission === "unsupported"
                          ? "Browser notifications are not supported on this device."
                          : "Enable browser permission to receive automatic simulated danger alerts."}
                  </p>
                </div>
                <button
                  className={`toggle ${notifications ? "on" : ""}`}
                  role="switch"
                  aria-checked={notifications}
                  aria-label="Flood warning notifications"
                  onClick={toggleDangerNotifications}
                >
                  <span />
                </button>
              </div>
              <div className="setting-row language-setting">
                <div>
                  <strong>
                    {language === "ja" ? "表示言語" : "Display language"}
                  </strong>
                  <p>
                    {language === "ja"
                      ? "英語または日本語を選択できます。"
                      : "Choose English or Japanese."}
                  </p>
                </div>
                <div
                  className="language-switch"
                  aria-label="Language selection"
                >
                  <button
                    className={language === "en" ? "active" : ""}
                    aria-pressed={language === "en"}
                    onClick={() => onLanguageChange("en")}
                  >
                    EN
                  </button>
                  <button
                    className={language === "ja" ? "active" : ""}
                    aria-pressed={language === "ja"}
                    onClick={() => onLanguageChange("ja")}
                  >
                    日本語
                  </button>
                </div>
              </div>
              <div className="settings-mode-setting">
                <div className="settings-mode-heading">
                  <strong>
                    {language === "ja" ? "表示モード" : "Display mode"}
                  </strong>
                  <p>
                    {language === "ja"
                      ? "使いやすい表示モードを選んでください。"
                      : "Choose the view that feels easiest to use."}
                  </p>
                </div>
                <div className="auth-mode-grid" role="radiogroup" aria-label={language === "ja" ? "表示モード" : "Display mode"}>
                  {([
                    {
                      value: "standard",
                      label: language === "ja" ? "標準" : "Standard",
                      hint: language === "ja" ? "すべての機能を表示" : "All features",
                    },
                    {
                      value: "senior",
                      label: language === "ja" ? "シニア" : "Senior",
                      hint: language === "ja" ? "見やすく、簡単な操作" : "Larger, simpler view",
                    },
                    {
                      value: "kids",
                      label: language === "ja" ? "キッズ" : "Kids",
                      hint: language === "ja" ? "短く、やさしい案内" : "Short, gentle guidance",
                    },
                  ] as const).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={account.profile === option.value}
                      className={`auth-mode-option ${account.profile === option.value ? "selected" : ""}`}
                      onClick={() => {
                        onProfileChange(option.value)
                        setToast(
                          language === "ja"
                            ? `${option.label}モードに切り替えました。`
                            : `Switched to ${option.label} mode.`,
                        )
                      }}
                    >
                      <strong>{option.label}</strong>
                      <span>{option.hint}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <strong>{t("Current location")}</strong>
                  <p>
                    {t(currentLocation)} ·{" "}
                    {currentLocation === registeredLocationLabel
                      ? "Registered device location"
                      : "Demo location"}
                  </p>
                </div>
                <Icon name="pin" size={18} />
              </div>
              <button
                className="primary-button full-width"
                onClick={() => {
                  setModal(null)
                  setToast(
                    "Your preferences have been updated for this session.",
                  )
                }}
              >
                {t("Save preferences")}
                <Icon name="check" size={17} />
              </button>
              <button
                className="outline-button full-width auth-signout"
                onClick={onSignOut}
              >
                {t("Sign out")}
                <Icon name="arrow" size={17} />
              </button>
            </>
          )}
          {modal === "sos" && (
            <div className="sos">
              {kidsMode && (
                <p className="sos-first">
                  {ja ? "ちかくに おとなが いたら、まず おとなに いってね。" : "If a grown-up is near, tell them first."}
                </p>
              )}
              {kidsMode && (
                <KidHelp
                  state={familyHelp.state}
                  update={familyHelp.update}
                  language={language}
                  onMeet={(shelter) =>
                    followPlan({
                      id: `meet-${shelter.id}`,
                      shelter: {
                        id: shelter.id,
                        name: shelter.name,
                        address: shelter.address,
                        point: [shelter.lat, shelter.lng],
                      },
                    })
                  }
                />
              )}
              <a className="sos-119" href="tel:119">
                <Icon name="phone" size={34} />
                <span>
                  <strong>{kidsMode && ja ? "119に でんわ" : ja ? "119に電話する" : "Call 119"}</strong>
                  <small>{kidsMode && ja ? "けが・かじ・みずから でられない とき" : ja ? "けが・火事・水で動けないとき" : "Injury, fire, or trapped by water"}</small>
                </span>
              </a>
              <a className="sos-110" href="tel:110">
                <Icon name="phone" size={28} />
                <span>
                  <strong>{kidsMode && ja ? "110に でんわ" : ja ? "110に電話する" : "Call 110"}</strong>
                  <small>{kidsMode && ja ? "けいさつ" : ja ? "警察" : "Police"}</small>
                </span>
              </a>
              <p>
                {kidsMode && ja
                  ? "ほんとうに こまった ときだけ かけてね。いまいる ばしょを つたえよう。"
                  : ja
                    ? "本物の119番・110番につながります。つながったら、今いる場所を伝えてください。家族への連絡は自動では送られません。"
                    : "These call the real emergency services in Japan. Tell them where you are. Your family is not notified automatically."}
              </p>
            </div>
          )}
          {modal === "help" && (
            <>
              <div className="emergency-call">
                <Icon name="phone" size={25} />
                <div>
                  <strong>{t("In immediate danger?")}</strong>
                  <p>{t("Call 119 for fire or ambulance assistance.")}</p>
                </div>
                <a href="tel:119">
                  {t("Call 119")}
                  <Icon name="external" size={15} />
                </a>
              </div>
              <a
                className="resource-link"
                href="https://www.jma.go.jp/jma/indexe.html"
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  <strong>Japan Meteorological Agency</strong>
                  <small>
                    {language === "ja"
                      ? "公式の警報・気象情報"
                      : "Official warnings and weather forecasts"}
                  </small>
                </span>
                <Icon name="external" size={18} />
              </a>
              <a
                className="resource-link"
                href="https://www.bousai.go.jp/index-e.html"
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  <strong>Cabinet Office · Disaster Management</strong>
                  <small>
                    {language === "ja"
                      ? "防災・災害対応情報"
                      : "Preparedness and disaster response guidance"}
                  </small>
                </span>
                <Icon name="external" size={18} />
              </a>
              <a
                className="resource-link"
                href="https://www.bousai.metro.tokyo.lg.jp/foreign/english/index.html"
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  <strong>Tokyo Metropolitan Government</strong>
                  <small>
                    {language === "ja"
                      ? "東京都の防災情報"
                      : "Local information and emergency resources"}
                  </small>
                </span>
                <Icon name="external" size={18} />
              </a>
              <div className="info-note">
                <Icon name="shield" size={18} />
                <p>
                  Flooding can be especially dangerous for people with mobility,
                  sensory, or cognitive disabilities. The distress function helps
                  nearby users spot urgent support needs and coordinate quick
                  assistance when a safe route is required.
                </p>
              </div>
            </>
          )}
          {modal === "location-permission" && (
            <>
              <div className="location-detail">
                <Icon name="pin" size={32} />
                <h3>{language === "ja" ? "周辺の地図を表示" : "Center the map on your location"}</h3>
                <p>
                  {language === "ja" ? "現在地をアカウントに保存します。浸水警報と浸水区域はデモ用です。" : "Your location will be saved to your account. Flood warnings and flood zones are simulated."}
                </p>
              </div>
              {locationError && (
                <div className="info-note warning-note" role="alert">
                  <Icon name="warning" size={16} />
                  <p>{t(locationError)}</p>
                </div>
              )}
              <button
                className="primary-button full-width"
                onClick={requestDeviceLocation}
                disabled={locating}
              >
                {locating
                  ? t("Finding your location…")
                  : t("Allow location access")}
                <Icon name="pin" size={17} />
              </button>
              <button
                className="outline-button full-width"
                onClick={skipLocationPrompt}
                disabled={locating}
              >
                {t("Not now")}
              </button>
            </>
          )}
          {modal === "location" && (
            <>
              <div className="location-detail">
                <Icon name="pin" size={32} />
                <h3>{t(currentLocation)}</h3>
                <p>
                  {registeredLocationLabel
                    ? "Use your registered device location or choose a simulated location in Japan."
                    : "Choose a simulated location in Japan, or share your device location."}
                </p>
              </div>
              {locationError && (
                <div className="info-note warning-note" role="alert">
                  <Icon name="warning" size={16} />
                  <p>{t(locationError)}</p>
                </div>
              )}
              <div className="demo-location-options">
                {registeredLocationLabel && account.location && (
                  <button
                    className={
                      currentLocation === registeredLocationLabel
                        ? "selected"
                        : ""
                    }
                    onClick={() => {
                      setCurrentLocation(registeredLocationLabel)
                      setToast("Using your registered device location.")
                    }}
                  >
                    <Icon name="pin" size={17} />
                    <span>
                      <strong>{registeredLocationLabel}</strong>
                      <small>
                        Registered device location · ±{account.location.accuracy} m
                      </small>
                    </span>
                    {currentLocation === registeredLocationLabel && (
                      <Icon name="check" size={17} />
                    )}
                  </button>
                )}
                <button onClick={requestDeviceLocation} disabled={locating}>
                  <Icon name="locate" size={17} />
                  <span>
                    <strong>
                      {locating
                        ? t("Finding your location…")
                        : registeredLocationLabel
                          ? t("Update my device location")
                          : t("Share my device location")}
                    </strong>
                    <small>Uses your browser's location permission</small>
                  </span>
                </button>
                {japanDemoLocations.map((location) => (
                  <button
                    key={location}
                    className={currentLocation === location ? "selected" : ""}
                    onClick={() => {
                      setCurrentLocation(location)
                      setToast(`Demo location changed to ${location}.`)
                    }}
                  >
                    <Icon name="pin" size={17} />
                    <span>
                      <strong>{t(location)}</strong>
                      <small>Simulated Japan location</small>
                    </span>
                    {currentLocation === location && (
                      <Icon name="check" size={17} />
                    )}
                  </button>
                ))}
              </div>
              <button
                className="primary-button full-width"
                onClick={() => {
                  setPage("Flood map")
                  setModal(null)
                }}
              >
                {t("View this area")}
                <Icon name="map" size={17} />
              </button>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}

function RouteSearch({
  map,
  origin,
  device,
  language,
  shelters,
  signedIn,
  liveStatus,
  started,
  onStarted,
}: {
  map: LeafletMap
  origin: LatLngTuple
  device: boolean
  language: Language
  shelters: FloodShelter[]
  signedIn: boolean
  liveStatus: LiveStatus
  started: boolean
  onStarted: (started: boolean) => void
}) {
  const ja = language === "ja"
  const [tap, setTap] = useState<LatLngTuple>()
  const [mode, setMode] = useState<Mode>("foot-walking")
  const [selection, setSelection] = useState("")
  const [result, setResult] = useState<Result>()
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const mounted = useRef(false)
  const start = tap ?? origin
  const [lat, lng] = start
  const options = useMemo(
    () => nearestShelters([lat, lng], shelters),
    [lat, lng, shelters],
  )
  const crowding = useCrowding(
    options.map((item) => item.id),
    signedIn,
  )
  const shelter = options.find((item) => item.id === selection)
  // 現在地が分からないまま、別の場所からの経路を出さないようにします。
  const needsStart = liveStatus !== "idle" && !tap
  const goal = useMemo(() => (shelter ? [shelter] : noShelters), [shelter])
  const startedRef = useRef(started)
  startedRef.current = started
  const fallback = result?.error === "limit"
  const path = result?.route
  const closest = options[0]

  useEffect(() => {
    mounted.current = true
    function pick(event: LeafletMouseEvent) {
      // 移動中にうっかり地図にさわっても、経路が消えないようにします。
      if (locked.current || startedRef.current) return
      setTap([event.latlng.lat, event.latlng.lng])
      setResult(undefined)
      setSelection("")
    }
    map.on("click", pick)
    return () => {
      mounted.current = false
      map.off("click", pick)
      onStarted(false)
    }
  }, [map, onStarted])

  useEffect(() => {
    if (!started) return
    map.closePopup()
    map.getContainer().scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [map, started])

  useEffect(() => {
    const overlay = layerGroup().addTo(map)
    if (tap) {
      circleMarker(tap, {
        radius: 8,
        weight: 3,
        color: "white",
        fillColor: "#075394",
        fillOpacity: 1,
        interactive: false,
      }).addTo(overlay)
    }
    if (path || fallback) {
      const bounds = latLng(lat, lng).toBounds(30)
      if (path) {
        const line = polyline(path.path, {
          color: fallback ? "#6d5c93" : "#0658ac",
          weight: 5,
          interactive: false,
        }).addTo(overlay)
        bounds.extend(line.getBounds())
      }
      if (fallback && closest) {
        polyline([[lat, lng], closest.point], {
          color: "#a34019",
          weight: 3,
          dashArray: "5 10",
          interactive: false,
        }).addTo(overlay)
        bounds.extend(closest.point)
      }
      map.fitBounds(bounds, { padding: [45, 75], maxZoom: 16, animate: false })
    }
    return () => {
      overlay.remove()
    }
  }, [map, tap, path, fallback, lat, lng, closest])

  // 検索するのは、ボタンを押したときだけです。
  async function search(target: FloodShelter, by: Mode) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setSelection(target.id)
    setMode(by)
    setResult(undefined)
    try {
      const response = await searchRoute(start, target, by, routeAreas)
      if (!mounted.current) return
      setResult(response)
      if (response.route)
        map.getContainer().scrollIntoView({ block: "nearest", behavior: "smooth" })
    } finally {
      locked.current = false
      if (mounted.current) setBusy(false)
    }
  }
  function evacuate(target: FloodShelter) {
    if (signedIn && crowding.counts && crowding.mine !== target.id)
      crowding.choose(target.id)
    search(target, mode)
  }

  return (
    <section
      id="route-search"
      aria-label={ja ? "避難経路の検索" : "Route search"}
    >
      <NearestMarkers
        map={map}
        shelters={needsStart ? noShelters : started ? goal : options}
        firstNumber={started && shelter ? options.indexOf(shelter) + 1 : 1}
        language={language}
        fitFrom={start}
      />
      {needsStart ? (
        <p className="near-wait" role="status">
          {liveStatus === "locating"
            ? ja
              ? "現在地を調べています…"
              : "Finding your location…"
            : ja
              ? "現在地が分かりませんでした。下の地図をタップして、今いる場所を選んでください。"
              : "We couldn't find your location. Tap the map below to choose where you are."}
        </p>
      ) : started && shelter && path ? (
        <div className="near-started">
          <span>{ja ? "避難先" : "Going to"}</span>
          <strong>{shelter.name}</strong>
          <small>{shelter.address}</small>
          <p>
            {mode === "foot-walking" ? (ja ? "徒歩" : "Walk") : ja ? "車" : "Car"}
            {" · "}{formatMeters(path.meters)}{" · "}
            {ja ? `約${Math.ceil(path.seconds / 60)}分` : `about ${Math.ceil(path.seconds / 60)} min`}
          </p>
          {shelter.note && <small className="near-note">{ja ? "備考：" : "Note: "}{shelter.note}</small>}
          <button type="button" onClick={() => onStarted(false)}>
            {ja ? "ほかの避難所を見る" : "See other shelters"}
          </button>
        </div>
      ) : (
      <>
      <div className="near-head">
        <strong>{ja ? "近い避難所" : "Nearest shelters"}</strong>
        <span>
          {ja ? "出発地：" : "From: "}
          {tap
            ? ja ? "地図で選んだ場所" : "map pin"
            : device
              ? ja ? "現在地" : "your location"
              : ja ? "デモ地点" : "demo location"}
        </span>
        {tap && liveStatus !== "failed" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setTap(undefined)
              setSelection("")
              setResult(undefined)
              map.panTo(origin)
            }}
          >
            {device ? (ja ? "現在地に戻す" : "Use my location") : ja ? "デモ地点に戻す" : "Reset"}
          </button>
        )}
      </div>
      <div className="near-list" role="group" aria-label={ja ? "避難所" : "Shelter"}>
        {options.map((item, index) => {
          const chosen = item.id === shelter?.id
          return (
            <div key={item.id} className={`near-card ${chosen ? "chosen" : ""}`}>
              <strong>{index + 1}. {item.name}</strong>
              <small>{item.address}</small>
              <small>{ja ? "直線で" : "Straight line: "}{formatMeters(item.meters)}</small>
              {item.note && <small className="near-note">{ja ? "備考：" : "Note: "}{item.note}</small>}
              {crowding.counts && (
                <small className="near-count">
                  {ja
                    ? `このアプリで向かっている人：${crowding.counts[item.id]}人${crowding.mine === item.id ? "（あなたを含む）" : ""}`
                    : `Heading here in this app: ${crowding.counts[item.id]}${crowding.mine === item.id ? " (including you)" : ""}`}
                </small>
              )}
              <button
                type="button"
                className="near-go"
                disabled={busy || crowding.saving}
                onClick={() => evacuate(item)}
              >
                {busy && chosen
                  ? ja ? "経路を調べています…" : "Finding a route…"
                  : ja ? "ここへ避難する" : "Go to this shelter"}
              </button>
              {crowding.mine === item.id && (
                <button
                  type="button"
                  className="near-cancel"
                  disabled={busy || crowding.saving}
                  onClick={() => {
                    crowding.choose(null)
                    setSelection("")
                    setResult(undefined)
                  }}
                >
                  {ja ? "取り消す" : "Cancel"}
                </button>
              )}
            </div>
          )
        })}
      </div>
      <div className="near-info" role="status">
        {crowding.failed && (
          <p>{ja ? "混雑情報を取得できません。" : "Crowding information is unavailable."}</p>
        )}
        {crowding.saveFailed && (
          <p className="ors-error">{ja ? "避難先を保存できませんでした。もう一度お試しください。" : "Could not save your choice. Please try again."}</p>
        )}
        {crowding.mine && !options.some((item) => item.id === crowding.mine) && (
          <p>
            {ja ? "ここにない避難所を避難先に選んでいます。" : "You chose a shelter that is not listed here."}{" "}
            <button type="button" disabled={crowding.saving} onClick={() => crowding.choose(null)}>
              {ja ? "取り消す" : "Cancel"}
            </button>
          </p>
        )}
      </div>
      <div role="status" aria-live="polite">
        {result?.error && (
          <p className="ors-error">{routeMessage(result.error, ja)}</p>
        )}
        {fallback && (
          <p>
            {ja
              ? "破線は方向の目安だけです。道路・浸水を考慮しないため、たどらないでください。"
              : "Dashed line shows direction only. It ignores roads and floodwater. Do not follow it."}
          </p>
        )}
        {path && (
          <strong className="ors-result">
            {fallback
              ? ja
                ? "前回の経路（期限切れ）"
                : "Previous route (expired)"
              : result?.cached
                ? ja
                  ? "保存済み経路"
                  : "Cached route"
                : ja
                  ? "経路候補"
                  : "Suggested route"}
            {" · "}
            {path.meters < 1000
              ? Math.round(path.meters) + " m"
              : (path.meters / 1000).toFixed(2) + " km"}
            {" · "}
            {Math.ceil(path.seconds / 60)}
            {ja ? "分" : " min"} · openrouteservice / HeiGIT
          </strong>
        )}
      </div>
      {path && !result?.error && (
        <button type="button" className="near-start" onClick={() => onStarted(true)}>
          {ja ? "スタート" : "Start"} <Icon name="arrow" size={22} />
        </button>
      )}
      <div className="near-mode" role="group" aria-label={ja ? "移動方法" : "Travel mode"}>
        {(["foot-walking", "driving-car"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === mode}
            disabled={busy}
            onClick={() => {
              if (value === mode) return
              if (shelter) search(shelter, value)
              else setMode(value)
            }}
          >
            {value === "foot-walking" ? (ja ? "徒歩" : "Walk") : ja ? "車" : "Car"}
          </button>
        ))}
      </div>
      </>
      )}
      <p className="ors-safety">
        {ja
          ? "浸水した場所には、徒歩でも車でも入らないでください。自治体の指示を優先してください。地図の浸水区域は見本で、実際の状況ではありません。"
          : "Never walk or drive through floodwater. Follow your city's instructions first. The flood zone on this map is a sample, not real conditions."}
      </p>
      <details className="near-details">
        <summary>{ja ? "くわしく" : "Details"}</summary>
        <p>
          {ja
            ? "地図をタップすると、出発地を変えられます。「ここへ避難する」を押すと、出発地・避難所・浸水区域を経路サービスに送ります。経路は参考情報です。避難所は国土地理院の公開データです。"
            : "Tap the map to change the start. Choosing a shelter sends the start, shelter and flood zone to the routing service. Routes are suggestions. Shelters are public data."}
        </p>
        <p>
          {ja
            ? "人数は、ログインして「ここへ避難する」を押した人だけです（3時間まで）。実際の混雑とは違う場合があります。"
            : "Counts only include signed-in people who chose a shelter in the last 3 hours. Actual crowding may differ."}
        </p>
      </details>
    </section>
  )
}
