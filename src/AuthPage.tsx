import DemoModes from "./DemoModes"
import Watermark from "./Watermark"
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
    setShowPassword(false)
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
  const [demoMode, setDemoMode] = useState<Account["profile"]>("standard")
  const modePicker = (
    <DemoModes language={language} value={demoMode} onChange={setDemoMode} />
  )
  function openDemo() {
    try {
      onAuthenticated(enterDemo(demoMode))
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
  function goHome() {
    switchMode("signin")
    setHome(true)
    window.scrollTo(0, 0)
  }
  if (home)
    return (
      <div className="welcome" lang={language}>
        <section className="public-home">
          <header>
            <Watermark />
            <nav>
              <a href="#flood-map">{ja ? "浸水マップ" : "Flood map"}</a>
              <a href="#features">{ja ? "防災準備" : "Preparedness"}</a>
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
          <div className="planning">
            <div className="planning-inner">
              <div className="planning-copy">
                <div className="region">
                  {renderIcon("map")}
                  {ja ? "東京都江戸川区" : "Edogawa, Tokyo"}
                </div>
                <h1>
                  {ja
                    ? "家族のための水害対策"
                    : "Flood preparedness for your household"}
                </h1>
                <p>
                  {ja
                    ? "避難所や避難経路の例を確認し、家族の安否確認を練習できます。"
                    : "Explore sample evacuation routes, review shelter locations and practice checking in with family."}
                </p>
                <div className="demo-label">
                  {ja ? "デモの表示モード" : "Demo display mode"}
                </div>
                {modePicker}
                <div className="planning-actions">
                  <button onClick={openDemo}>
                    {ja ? "デモを開く" : "Open demo"}
                    {renderIcon("arrow")}
                  </button>
                  <button onClick={() => openAccount("signup")}>
                    {ja ? "アカウント作成" : "Create account"}
                  </button>
                </div>
              </div>
              <section
                id="flood-map"
                aria-label={ja ? "浸水マップの例" : "Flood map preview"}
              >
                {renderMap(openDemo)}
                <div className="map-caption">
                  {renderIcon("shield")}
                  <p>
                    <strong>{ja ? "訓練用マップ" : "Training map"}</strong>{" "}
                    {ja
                      ? "浸水・避難所・避難経路は架空です。避難判断には使用しないでください。"
                      : "Flood zones, shelters and routes are simulated. Do not use this map for evacuation decisions."}
                  </p>
                </div>
              </section>
            </div>
          </div>
        </section>
        <div className="agency">
          <div>
            {renderIcon("bell")}
            <strong>
              {ja ? "現在の警報・注意報" : "Current weather warnings"}
            </strong>
          </div>
          <a
            href={
              ja
                ? "https://www.jma.go.jp/"
                : "https://www.jma.go.jp/jma/indexe.html"
            }
            target="_blank"
            rel="noreferrer"
          >
            {ja ? "気象庁" : "Japan Meteorological Agency"} ↗
          </a>
        </div>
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
              ja ? "警報の例を確認" : "Review a sample warning",
            ],
            [
              "route",
              ja ? "避難経路" : "Evacuation routes",
              ja ? "避難経路の例を確認" : "Explore a practice route",
            ],
            [
              "users",
              ja ? "家族の安否" : "Family check-ins",
              ja ? "安否確認を練習" : "Practice sharing your status",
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
        <footer className="public-footer">
          <Watermark />
          <div>
            <span>Founder</span>
            <strong lang="ja">代継統直</strong>
            <span lang="ja">（よつぎもとなお）</span>
          </div>
        </footer>
      </div>
    )
  return (
    <div className="auth-shell">
      <aside className="auth-story">
        <div className="auth-brand-row">
          <button
            disabled={busy}
            onClick={goHome}
            aria-label={ja ? "ホーム" : "Home"}
          >
            <Watermark />
          </button>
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
        <div className="account-intro">
          <h1>{ja ? "水害に備える" : "Flood preparedness"}</h1>
          <p>
            {ja
              ? "家族の防災計画と備蓄リストを確認できます。"
              : "Review your household plan and keep track of emergency supplies."}
          </p>
          <p>
            {ja
              ? "警報、避難所、避難経路は訓練用です。"
              : "Warnings, shelters and evacuation routes are simulated for practice."}
          </p>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-top-note">
          <button disabled={busy} onClick={goHome}>
            ← {ja ? "ホーム" : "Home"}
          </button>
        </div>
        <div className="auth-form-container">
          <h2>
            {mode === "signin"
              ? ja
                ? "おかえりなさい"
                : "Welcome back"
              : ja
                ? "アカウント作成"
                : "Create your account"}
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
            </fieldset>
          </form>
          <div className="auth-divider">
            <span />
            {t("or take a look around")}
            <span />
          </div>
          {modePicker}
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
              {ja
                ? "デモはこのブラウザ内で動作します。警報、避難所、家族の位置は訓練用です。"
                : "The demo stays in this browser. Alerts, shelters and family locations are simulated."}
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
