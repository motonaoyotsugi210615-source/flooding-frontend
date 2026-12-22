import Evacuation from "./Evacuation"
import DemoModes from "./DemoModes"
import Watermark from "./Watermark"
import { useEffect, useRef, useState } from "react"
import "./leaflet.css"
import RainMap from "./RainMap"
import type { ReactNode } from "react"
import AuthPage from "./AuthPage"
import {
  ApiError,
  loadAccountData,
  restoreSession,
  saveAccountData,
  signOut,
  updateAccountProfile,
} from "./auth"
import type { Account, AccountProfile } from "./auth"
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
  onSessionExpired,
  onSignOut,
}: {
  account: Account
  language: Language
  onLanguageChange: (language: Language) => void
  onProfileChange: (profile: AccountProfile) => void
  onSessionExpired: () => void
  onSignOut: () => void
}) {
  const t = (text: string) => translate(language, text)
  const ja = language === "ja"
  const [toast, setToast] = useState("")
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
      setToast(ja ? "登録済みです。" : "Already on your list.")
      return
    }
    setCustomItems({
      ...customItems,
      [stage]: [...(customItems[stage] || []), item],
    })
    setCustomDraft("")
    setToast("")
  }
  const guest = account.id === "demo"
  const [view, setView] = useState<"overview" | "routes" | "list">("overview")
  const [point, setPoint] = useState<[number, number]>()
  const [positionStatus, setPositionStatus] = useState("")
  const [message, setMessage] = useState("")
  const [shareStatus, setShareStatus] = useState("")
  const [sync, setSync] = useState(guest ? "local" : "loading")
  const lastSaved = useRef("")
  const queue = useRef(Promise.resolve())
  useEffect(() => {
    if (guest) return
    let active = true
    loadAccountData()
      .then((data) => {
        if (!active) return
        lastSaved.current = JSON.stringify({
          checked: data.checked,
          customItems: data.customItems,
        })
        setChecked(data.checked)
        setCustomItems(data.customItems)
        setSync("ready")
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) onSessionExpired()
        else setSync("local")
      })
    return () => {
      active = false
    }
  }, [account.id, guest])
  useEffect(() => {
    if (sync === "loading") return
    try {
      localStorage.setItem(
        "floodguard.checks." + account.id,
        JSON.stringify(checked),
      )
      localStorage.setItem(
        "floodguard.custom-checks." + account.id,
        JSON.stringify(customItems),
      )
    } catch {
      setToast(ja ? "端末に保存できません。" : "Device storage unavailable.")
    }
    const snapshot = JSON.stringify({ checked, customItems })
    if (sync !== "ready" || snapshot === lastSaved.current) return
    lastSaved.current = snapshot
    queue.current = queue.current
      .then(async () => {
        await saveAccountData({ checked, customItems })
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) onSessionExpired()
        else setSync("local")
      })
  }, [sync, checked, customItems, account.id])
  function locate() {
    if (!navigator.geolocation) {
      setPositionStatus(
        ja ? "位置情報を利用できません" : "Location unavailable",
      )
      return
    }
    setPositionStatus(ja ? "位置情報を取得中…" : "Locating…")
    navigator.geolocation.getCurrentPosition(
      ({ coords, timestamp }) => {
        setPoint([coords.latitude, coords.longitude])
        setPositionStatus(
          new Date(timestamp).toLocaleTimeString(ja ? "ja-JP" : "en-GB") +
            " · ±" +
            Math.round(coords.accuracy) +
            " m",
        )
      },
      () =>
        setPositionStatus(
          ja
            ? "位置を取得できません。端末の設定をご確認ください。"
            : "Location unavailable. Check device permissions.",
        ),
      { timeout: 12000, enableHighAccuracy: true },
    )
  }
  async function share() {
    const text = message.trim()
    if (!text) return
    try {
      if (navigator.share) {
        await navigator.share({ text })
        setShareStatus(
          ja
            ? "共有操作が終了しました。到達は確認できません。"
            : "Sharing closed. Delivery is unconfirmed.",
        )
      } else {
        await navigator.clipboard.writeText(text)
        setShareStatus(
          ja
            ? "コピーしました。連絡アプリに貼り付けて送信してください。"
            : "Copied. Paste and send in your messaging app.",
        )
      }
    } catch {
      setShareStatus(
        ja ? "共有を完了できませんでした。" : "Sharing did not complete.",
      )
    }
  }
  const kids = account.profile === "kids"
  const tabs = [
    ["overview", "grid", ja ? "防災情報" : "Overview"],
    ["routes", "route", ja ? "避難ルート" : "Evacuation"],
    ["list", "book", ja ? "防災リスト" : "Checklist"],
  ] as const
  const sources = [
    [
      "bell",
      ja ? "気象庁" : "Japan Meteorological Agency",
      ja ? "地域の警報・注意報" : "Weather warnings",
      "https://www.jma.go.jp/bosai/",
    ],
    [
      "cloud",
      ja ? "国土交通省" : "MLIT",
      ja ? "河川水位・川の防災情報" : "River levels",
      "https://www.river.go.jp/",
    ],
    [
      "map",
      ja ? "国土地理院" : "GSI Japan",
      ja ? "ハザードマップ" : "Hazard maps",
      "https://disaportal.gsi.go.jp/",
    ],
  ] as const
  const family = (
    <section className="ops-panel ops-message">
      <h2>
        <Icon name="users" />
        {kids
          ? ja
            ? "かぞくに つたえる"
            : "Tell my family"
          : ja
            ? "家族への連絡"
            : "Family message"}
      </h2>
      <textarea
        aria-label={ja ? "メッセージ" : "Message"}
        placeholder={
          ja ? "今の状況や居場所を入力" : "Write your status or meeting point"
        }
        value={message}
        onChange={(e) => {
          setMessage(e.target.value)
          setShareStatus("")
        }}
      />
      <button
        className="ops-primary"
        disabled={!message.trim()}
        onClick={share}
      >
        {typeof navigator.share === "function"
          ? ja
            ? "共有先を選ぶ"
            : "Choose how to share"
          : ja
            ? "メッセージをコピー"
            : "Copy message"}
      </button>
      <small role="status">
        {shareStatus ||
          (ja
            ? "宛先を選んでご自身で送信してください。自動送信はありません。"
            : "Choose a recipient and send it yourself. Nothing is sent automatically.")}
      </small>
    </section>
  )
  return (
    <div className="ops" lang={language} data-mode={account.profile}>
      <header className="ops-head">
        <div>
          <button aria-label="MizuAlert" onClick={() => setView("overview")}>
            <Watermark />
          </button>
          <nav>
            {tabs.map(([id, icon, label]) => (
              <button
                key={id}
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                <Icon name={icon} size={18} />
                {label}
              </button>
            ))}
          </nav>
          <div>
            <button onClick={() => onLanguageChange(ja ? "en" : "ja")}>
              {ja ? "English" : "日本語"}
            </button>
            <button
              onClick={() => {
                onSignOut()
                window.scrollTo(0, 0)
              }}
            >
              {guest ? (ja ? "ホーム" : "Home") : t("Sign out")}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="ops-intro">
          <div>
            <span>
              {guest ? (ja ? "ゲスト" : "Guest") : account.name} / MizuAlert
            </span>
            <h1>{tabs.find(([id]) => id === view)?.[2]}</h1>
            <p>
              {ja
                ? "警報・避難情報は気象庁と自治体の最新の発表をご確認ください。"
                : "Check current warnings and evacuation notices with JMA and your local authorities."}
            </p>
          </div>
          <DemoModes
            language={language}
            value={account.profile}
            onChange={onProfileChange}
          />
        </section>
        <div className="ops-grid">
          <div className="ops-column">
            {view !== "list" && (
              <section className="ops-position">
                <button onClick={locate}>
                  <Icon name="locate" />
                  {ja ? "現在地を取得" : "Locate me"}
                </button>
                <span role="status">
                  {positionStatus ||
                    (ja
                      ? "許可した場合のみ取得・アカウントに保存しません"
                      : "Only on request · Not saved to your account")}
                </span>
              </section>
            )}
            {view === "overview" && (
              <>
                {kids && family}
                <section className="ops-panel ops-map">
                  <RainMap language={language} point={point} />
                </section>
                <button
                  className="ops-route-link"
                  onClick={() => setView("routes")}
                >
                  <Icon name="route" />
                  {ja ? "避難ルートを確認" : "Explore evacuation routes"}
                  <Icon name="arrow" />
                </button>
              </>
            )}
            {view === "routes" && <Evacuation ja={ja} point={point} />}
            {view === "list" && (
              <section className="ops-panel ops-list">
                <h2>
                  {t("Your flood-ready checklist")}{" "}
                  <span>
                    {
                      visibleChecklistItems.filter((i) => checked.includes(i))
                        .length
                    }{" "}
                    / {visibleChecklistItems.length}
                  </span>
                </h2>
                <div className="ops-tabs">
                  {Object.keys(preparationItems).map((s) => (
                    <button
                      key={s}
                      aria-pressed={stage === s}
                      onClick={() => setStage(s)}
                    >
                      {t(s)}
                    </button>
                  ))}
                </div>
                <fieldset disabled={sync === "loading"}>
                  {visibleChecklistItems.map((item) => (
                    <div key={item}>
                      <label>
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
                        {t(item)}
                      </label>
                      {customItems[stage]?.includes(item) && (
                        <button
                          aria-label={(ja ? "削除 " : "Remove ") + item}
                          onClick={() => {
                            setCustomItems({
                              ...customItems,
                              [stage]: customItems[stage].filter(
                                (i) => i !== item,
                              ),
                            })
                            setChecked(checked.filter((i) => i !== item))
                          }}
                        >
                          <Icon name="close" />
                        </button>
                      )}
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      addCustomChecklistItem()
                    }}
                  >
                    <input
                      aria-label={ja ? "項目" : "Item"}
                      placeholder={ja ? "項目を追加" : "New item"}
                      value={customDraft}
                      maxLength={100}
                      onChange={(e) => setCustomDraft(e.target.value)}
                    />
                    <button className="ops-primary">
                      {ja ? "追加" : "Add"}
                    </button>
                  </form>
                </fieldset>
                <small role="status">
                  {toast ||
                    (sync === "local"
                      ? ja
                        ? "この端末のみ・同期なし"
                        : "This device only · Sync off"
                      : sync === "loading"
                        ? "…"
                        : "")}
                </small>
              </section>
            )}
          </div>
          <aside className="ops-column">
            <section className="ops-panel ops-sources">
              <h2>
                <Icon name="external" />
                {ja ? "公的な防災情報" : "Official sources"}
              </h2>
              {sources.map(([icon, agency, label, url]) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  <Icon name={icon} />
                  <span>
                    <small>{agency}</small>
                    {label}
                  </span>
                  ↗
                </a>
              ))}
            </section>
            {(!kids || view !== "overview") && family}
          </aside>
        </div>
        <footer>
          <a href="/philosophy">{ja ? "私たちの理念" : "Philosophy"}</a>
          <a href="mailto:mizualertjapan@gmail.com">mizualertjapan@gmail.com</a>
        </footer>
      </main>
    </div>
  )
}
