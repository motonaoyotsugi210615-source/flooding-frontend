import "./welcome.css"
import { useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { createAccount, enterDemo, signIn } from "./auth"
import type { Account } from "./auth"
import { translate } from "./i18n"
import type { Language } from "./i18n"

type AuthIcon = "shield" | "users" | "map" | "route" | "bell" | "arrow" | "check"

export default function AuthPage({
  onAuthenticated,
  renderIcon,
  renderMap,
  language,
  onLanguageChange,
}: {
  onAuthenticated: (account: Account) => void
  renderMap: (openDemo: () => void) => ReactNode
  renderIcon: (name: AuthIcon) => ReactNode
  language: Language
  onLanguageChange: (language: Language) => void
}) {
  const t = (text: string) => translate(language, text)
  const [mode, setMode] = useState<"signin" | "signup">("signin")
  const [name, setName] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [profile, setProfile] = useState<Account["profile"]>("standard")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const submitting = useRef(false)
  const errorRef = useRef<HTMLParagraphElement>(null)

  function switchMode(next: "signin" | "signup") {
    setMode(next)
    setError("")
    setPassword("")
    setConfirmPassword("")
    setShowPassword(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    setError("")
    if (mode === "signup" && password !== confirmPassword) {
      setError("Your passwords don’t match. Please check and try again.")
      requestAnimationFrame(() => errorRef.current?.focus())
      return
    }
    submitting.current = true
    setBusy(true)
    try {
      const account =
        mode === "signup"
          ? await createAccount(
              name,
              username,
              email,
              password,
              remember,
              profile,
            )
          : await signIn(email, password, remember)
      onAuthenticated(account)
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "We couldn’t open your account. Please try again.",
      )
      requestAnimationFrame(() => errorRef.current?.focus())
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  const [home, setHome] = useState(true)
  const ja = language === "ja"
  function openDemo() {
    try {
      onAuthenticated(enterDemo())
      window.scrollTo(0, 0)
    } catch {
      setError(
        ja
          ? "ブラウザのストレージを許可してください。"
          : "Allow site storage in your browser to open the demo.",
      )
    }
  }
  function openAccount(next: "signin" | "signup") {
    switchMode(next)
    setHome(false)
    window.scrollTo(0, 0)
  }
  if (home)
    return (
      <div className="welcome" lang={language}>
        <section className="river">
          <header>
            <div className="watermark">
              <svg
                width="37"
                height="42"
                viewBox="0 0 40 44"
                aria-hidden="true"
              >
                <path
                  fill="#0964ed"
                  d="M20 1C17 6 3 19 3 26a17 17 0 1 0 34 0C37 18 23 6 20 1"
                />
                <path
                  fill="#54dcff"
                  d="M4 24Q11 17 21 24T36 23Q35 38 20 38T4 24"
                />
                <path
                  fill="white"
                  d="M3 26Q10 20 19 26T37 24V28Q29 36 19 30T4 30Z"
                />
              </svg>
              MizuAlert
            </div>
            <nav>
              <a href="#flood-map">{ja ? "浸水マップ" : "Flood map"}</a>
              <a href="#features">{ja ? "機能" : "Features"}</a>
              <button onClick={openDemo}>
                {ja ? "デモを見る" : "Try demo"}
              </button>
            </nav>
            <div className="water-actions">
              <button onClick={() => onLanguageChange(ja ? "en" : "ja")}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <circle cx="12" cy="12" r="10" />
                  <ellipse cx="12" cy="12" rx="4" ry="10" />
                  <path d="M2 12H22" />
                </svg>
                {ja ? "English" : "日本語"}
              </button>
              <button
                className="login-link"
                onClick={() => openAccount("signin")}
              >
                {ja ? "ログイン" : "Sign in"}
              </button>
            </div>
          </header>
          <div className="river-copy">
            <h1>
              {ja ? "浸水リスクを知り、" : "Stay ahead of floods."}
              <br />
              <span>{ja ? "大切な人を守る。" : "Keep your family safe."}</span>
            </h1>
            <p>
              {ja
                ? "雨の動きを確認し、避難経路を調べ、家族の安否を共有できます。"
                : "Track rainfall, plan evacuation routes, and check in with loved ones."}
            </p>
            <div className="river-links">
              <button onClick={() => openAccount("signup")}>
                {ja ? "はじめる" : "Get started"}
                {renderIcon("arrow")}
              </button>
              <a href="#flood-map">
                {renderIcon("map")}
                {ja ? "マップを見る" : "Explore map"}
              </a>
            </div>
          </div>
        </section>
        {error && (
          <p role="alert" className="storage-warning">
            {error}
          </p>
        )}
        <section id="features">
          {([
            [
              "bell",
              ja ? "浸水警報" : "Flood alerts",
              ja ? "地域のリスクを確認" : "Check local flood risk",
            ],
            [
              "route",
              ja ? "避難経路" : "Evacuation routes",
              ja ? "近くの避難所を検索" : "Find nearby shelters",
            ],
            [
              "users",
              ja ? "家族の安否" : "Family check-ins",
              ja ? "安否を共有" : "Share your safety status",
            ],
          ] as const).map(([icon, title, detail]) => (
            <div key={icon}>
              <span>{renderIcon(icon)}</span>
              <div>
                <strong>{title}</strong>
                <p>{detail}</p>
              </div>
            </div>
          ))}
        </section>
        <section id="flood-map">
          <h2>{ja ? "浸水マップ" : "Flood map"}</h2>
          <p>
            {ja
              ? "東京都江戸川区 · 浸水・避難所情報はシミュレーションです。"
              : "Edogawa, Tokyo · Flood and shelter data are simulated."}
          </p>
          <div className="welcome-map">{renderMap(openDemo)}</div>
          <button onClick={openDemo}>
            {ja ? "デモを見る" : "Explore the demo"}
            {renderIcon("arrow")}
          </button>
        </section>
      </div>
    )
  return (
    <div className="auth-shell">
      <aside className="auth-story">
        <div className="auth-brand-row">
          <div className="brand auth-brand">
            <span className="brand-symbol">{renderIcon("shield")}</span>Mizu
            <span>Alert</span>
            <span className="brand-period">.</span>
          </div>
          <div
            className="language-switch auth-language"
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
        <div className="auth-story-content">
          <div className="eyebrow">{t("YOUR SAFETY COMPANION")}</div>
          <h1>
            {language === "ja" ? (
              "あなたと大切な人に、安心を。"
            ) : (
              <>
                Peace of mind.
                <br />
                For you and yours.
              </>
            )}
          </h1>
          <p>
            When the weather changes, you don’t have to face it alone. Stay
            informed, find safer ground, and keep your family close.
          </p>
          <div className="auth-map-illustration" aria-hidden="true">
            <svg viewBox="0 0 500 290" fill="none">
              <defs>
                <pattern
                  id="auth-streets"
                  width="64"
                  height="56"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(-15)"
                >
                  <rect width="64" height="56" fill="#e7ecdf" />
                  <rect
                    x="6"
                    y="6"
                    width="22"
                    height="18"
                    rx="3"
                    fill="#dce4d4"
                  />
                  <rect
                    x="36"
                    y="6"
                    width="22"
                    height="18"
                    rx="3"
                    fill="#dce4d4"
                  />
                  <rect
                    x="6"
                    y="32"
                    width="22"
                    height="18"
                    rx="3"
                    fill="#dce4d4"
                  />
                  <rect
                    x="36"
                    y="32"
                    width="22"
                    height="18"
                    rx="3"
                    fill="#dce4d4"
                  />
                  <path
                    d="M0 0h64M0 28h64M0 0v56M32 0v56"
                    stroke="#f4f6ee"
                    strokeWidth="5"
                  />
                </pattern>
              </defs>
              <rect
                width="500"
                height="290"
                rx="16"
                fill="url(#auth-streets)"
              />
              <path
                d="M-20 110C80 135 117 71 205 82S315 173 520 117"
                stroke="#d0dec5"
                strokeWidth="68"
              />
              <path
                d="M-20 110C80 135 117 71 205 82S315 173 520 117"
                stroke="#abcdd0"
                strokeWidth="28"
              />
              <path
                d="m30 280 125-83 132 4 105-122M224-20l-10 110 72 111 7 110"
                stroke="#fafbf6"
                strokeWidth="9"
              />
              <path
                d="m155 197 132 4 67-78"
                stroke="#2d8cab"
                strokeWidth="3"
                strokeDasharray="7 5"
              />
              <circle
                cx="155"
                cy="197"
                r="32"
                fill="#4aa2bf"
                fillOpacity=".15"
              />
              <circle
                cx="155"
                cy="197"
                r="21"
                fill="#4aa2bf"
                fillOpacity=".2"
              />
              <circle
                cx="155"
                cy="197"
                r="8"
                fill="#197b9c"
                stroke="white"
                strokeWidth="3"
              />
              <circle cx="354" cy="123" r="19" fill="white" />
              <circle cx="354" cy="123" r="15" fill="#287f9f" />
              <path
                d="m347 123 7-6 7 6v7h-14v-7Z"
                stroke="white"
                strokeWidth="1.5"
              />
              <path d="M352 130v-5h4v5" stroke="white" strokeWidth="1.5" />
            </svg>
            <div className="auth-family-bubble">
              <span className="avatar peach">
                JC<span className="avatar-check">{renderIcon("check")}</span>
              </span>
              <div>
                <strong>Jamie is safe</strong>
                <span>A little reassurance, in real time.</span>
              </div>
            </div>
            <div className="auth-map-label">
              {renderIcon("shield")}Your circle. Your peace of mind.
            </div>
          </div>
          <div className="auth-benefits">
            <span>{renderIcon("map")}Know what’s nearby</span>
            <span>{renderIcon("users")}Stay connected</span>
            <span>{renderIcon("shield")}Plan ahead</span>
          </div>
        </div>
        <div className="auth-story-footer">
          Prepared together. Safer together.
          <span>Illustrative demo experience</span>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-top-note">
          <button
            className="mr-4 text-blue-700"
            onClick={() => {
              setHome(true)
              setError("")
              window.scrollTo(0, 0)
            }}
          >
            ← MizuAlert
          </button>
          A little preparation. A lot of peace of mind.
        </div>
        <div className="auth-form-container">
          <div className="auth-welcome-icon">{renderIcon("shield")}</div>
          <div className="eyebrow">{t("WELCOME TO MIZUALERT")}</div>
          <h2>
            {mode === "signin"
              ? t("Good to have you here.")
              : t("A safer start, together.")}
          </h2>
          <p className="auth-subtitle">
            {mode === "signin"
              ? t("Sign in to your safety dashboard and family circle.")
              : t(
                  "Create your account and take the first step toward being flood ready.",
                )}
          </p>
          <div className="auth-tabs" aria-label="Choose account action">
            <button
              type="button"
              disabled={busy}
              className={mode === "signin" ? "active" : ""}
              aria-pressed={mode === "signin"}
              onClick={() => switchMode("signin")}
            >
              {t("Sign in")}
            </button>
            <button
              type="button"
              disabled={busy}
              className={mode === "signup" ? "active" : ""}
              aria-pressed={mode === "signup"}
              onClick={() => switchMode("signup")}
            >
              {t("Create account")}
            </button>
          </div>
          <form onSubmit={handleSubmit} aria-busy={busy}>
            <fieldset disabled={busy}>
              {mode === "signup" && (
                <>
                  <div className="auth-field">
                    <label className="form-label" htmlFor="auth-name">
                      {t("Your name")}
                    </label>
                    <input
                      id="auth-name"
                      className="text-input"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      autoComplete="name"
                      placeholder="e.g. Aoi Sato"
                      required
                      minLength={2}
                      maxLength={60}
                    />
                  </div>
                  <div className="auth-field">
                    <label className="form-label" htmlFor="auth-username">
                      {t("Username")}
                    </label>
                    <div className="username-input">
                      <span>@</span>
                      <input
                        id="auth-username"
                        className="text-input"
                        value={username}
                        onChange={(event) =>
                          setUsername(event.target.value.toLowerCase())
                        }
                        autoComplete="username"
                        placeholder="aoi.sato"
                        pattern="[a-z0-9][a-z0-9._-]{2,23}"
                        required
                        minLength={3}
                        maxLength={24}
                      />
                    </div>
                    <small className="auth-input-hint">
                      {t("Family can use this username to find you.")}
                    </small>
                  </div>
                </>
              )}
              <div className="auth-field">
                <label className="form-label" htmlFor="auth-email">
                  {mode === "signin"
                    ? t("Email or username")
                    : t("Email address")}
                </label>
                <input
                  id="auth-email"
                  className="text-input"
                  type={mode === "signin" ? "text" : "email"}
                  autoComplete={mode === "signin" ? "username" : "email"}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={
                    mode === "signin"
                      ? "aoi.sato or you@example.jp"
                      : "you@example.jp"
                  }
                  required
                  maxLength={254}
                />
              </div>
              <div className="auth-field">
                <label className="form-label" htmlFor="auth-password">
                  {t("Password")}
                </label>
                <div className="auth-password">
                  <input
                    id="auth-password"
                    className="text-input"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    placeholder={
                      mode === "signup"
                        ? "Create a password"
                        : "Enter your password"
                    }
                    required
                    minLength={mode === "signup" ? 8 : undefined}
                    maxLength={128}
                    aria-describedby={
                      mode === "signup" ? "password-hint" : undefined
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {mode === "signup" && (
                  <small id="password-hint" className="auth-input-hint">
                    At least 8 characters. Please don’t reuse a real password.
                  </small>
                )}
              </div>
              {mode === "signup" && (
                <>
                  <div className="auth-field">
                    <label className="form-label" htmlFor="auth-confirm">
                      {t("Confirm password")}
                    </label>
                    <input
                      id="auth-confirm"
                      className="text-input"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      autoComplete="new-password"
                      placeholder="Enter your password again"
                      required
                      maxLength={128}
                    />
                  </div>
                  <div className="auth-field">
                    <label className="form-label">Choose a mode</label>
                    <div className="auth-mode-grid">
                      {[
                        {
                          value: "standard",
                          label: "Standard mode",
                          hint: "Full view and all features",
                        },
                        {
                          value: "senior",
                          label: "Senior mode",
                          hint: "Larger text and simpler actions",
                        },
                        {
                          value: "kids",
                          label: "Kids mode",
                          hint: "Fewer steps and gentler instructions",
                        },
                      ].map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className={`auth-mode-option ${
                            profile === option.value ? "selected" : ""
                          }`}
                          aria-pressed={profile === option.value}
                          onClick={() =>
                            setProfile(option.value as Account["profile"])
                          }
                        >
                          <strong>{option.label}</strong>
                          <span>{option.hint}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              <label className="auth-remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                {t("Keep me signed in on this device")}
                <small>7 days</small>
              </label>
              {error && (
                <p
                  className="auth-error"
                  role="alert"
                  ref={errorRef}
                  tabIndex={-1}
                >
                  {error}
                </p>
              )}
              <button className="primary-button auth-submit" type="submit">
                {busy
                  ? t("Opening your dashboard…")
                  : mode === "signin"
                    ? t("Sign in")
                    : t("Create my account")}
                {!busy && renderIcon("arrow")}
              </button>
              <p className="account-persistence-note">
                {renderIcon("check")}
                {mode === "signup"
                  ? "Your account is saved securely, so you can sign in from any device."
                  : "Sign in with the email or username and password you registered with."}
              </p>
            </fieldset>
          </form>
          <div className="auth-divider">
            <span />
            {t("or take a look around")}
            <span />
          </div>
          <button
            className="outline-button auth-demo-button"
            disabled={busy}
            onClick={openDemo}
          >
            {renderIcon("map")}
            {t("Explore the demo")}
          </button>
          <div className="auth-demo-note">
            {renderIcon("shield")}
            <p>
              <strong>The demo stays in this browser.</strong> Accounts you
              create are stored on the MizuAlert server. Flood alerts, shelters
              and family locations shown in the app are simulated.
            </p>
          </div>
        </div>
        <footer className="auth-footer">
          <span>
            {t("In immediate danger?")} <a href="tel:119">{t("Call 119")}</a>
          </span>
          <a
            href="https://www.bousai.go.jp/index-e.html"
            target="_blank"
            rel="noreferrer"
          >
            {language === "ja"
              ? "内閣府 防災情報 ↗"
              : "Official flood-safety guidance ↗"}
          </a>
        </footer>
      </main>
    </div>
  )
}
