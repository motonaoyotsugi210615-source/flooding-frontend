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

const contactEmail = "mizualertjapan@gmail.com"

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
  const [paused, setPaused] = useState(false)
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
              <a href="/philosophy">{ja ? "理念" : "Philosophy"}</a>
              <a href="#community">{ja ? "団体向け" : "Organizations"}</a>
              <a href="#questions">{ja ? "よくある質問" : "FAQ"}</a>
              <a href="#contact">{ja ? "お問い合わせ" : "Contact"}</a>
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
          <div className="planning" data-paused={paused}>
            <div className="water-light" aria-hidden="true" />
            <svg
              className="terrain"
              aria-hidden="true"
              viewBox="0 0 1440 680"
              preserveAspectRatio="xMidYMid slice"
            >
              <g>
                {Array.from({ length: 27 }, (_, index) => (
                  <path
                    key={index}
                    transform={`translate(${index * 16} ${index * -8})`}
                    d="M-500 610 C-270 420 -70 850 270 770 S480 450 720 494 S1040 770 1160 380 S1180 30 1600 -10"
                  />
                ))}
              </g>
            </svg>
            <div className="planning-inner">
              <div className="planning-copy">
                <div className="region">
                  {renderIcon("map")}
                  {ja ? "東京都江戸川区" : "Edogawa, Tokyo"}
                  <button
                    className="motion-toggle"
                    onClick={() => setPaused(!paused)}
                    aria-label={
                      paused
                        ? ja
                          ? "背景の動きを再開"
                          : "Resume background motion"
                        : ja
                          ? "背景の動きを停止"
                          : "Pause background motion"
                    }
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      fill="currentColor"
                    >
                      <path
                        d={
                          paused
                            ? "M4 2L14 8 4 14Z"
                            : "M4 2h3v12H4zM9 2h3v12H9z"
                        }
                      />
                    </svg>
                  </button>
                </div>
                <h1>
                  {ja ? "家族で備える、" : "Flood preparedness"}
                  <br />
                  <span>{ja ? "水害対策。" : "for your household."}</span>
                </h1>
                <p>
                  {ja
                    ? "避難所や避難経路の例を確認し、家族の安否確認を練習できます。"
                    : "Explore sample evacuation routes, review shelter locations and practice checking in with family."}
                </p>
                <div className="demo-label">
                  {ja ? "デモの表示モード" : "Demo display mode"}
                  <span>{ja ? "個人利用は無料" : "Free for individuals"}</span>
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
                <div className="map-title">
                  <span>
                    {renderIcon("map")}
                    {ja ? "浸水マップ" : "Flood map"}
                  </span>
                  <span>{ja ? "訓練用データ" : "Simulation"}</span>
                </div>
                {renderMap(openDemo)}
                <div className="map-caption">
                  {renderIcon("shield")}
                  <p>
                    <strong>{ja ? "訓練用マップ" : "Training map"}</strong>{" "}
                    {ja
                      ? "避難所は国土地理院の公開データですが、浸水区域と警報は架空です。避難判断には使用しないでください。"
                      : "Shelters are public data, but flood zones and warnings are simulated. Do not use this map for evacuation decisions."}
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
                ? "https://www.jma.go.jp/bosai/"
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
          <p className="section-label">{ja ? "デモガイド" : "Demo guide"}</p>
          <h2>
            {ja ? "家族で練習する3つのこと" : "Three ways to practice together"}
          </h2>
          <ol>
            {([
              [
                "bell",
                ja ? "警報の見方を知る" : "Read a sample warning",
                ja
                  ? "標準モードで江戸川区の洪水警報の例を開き、対象地域と、地図上で示された浸水エリアを確認します。"
                  : "In Standard mode, open the sample warning for Edogawa. Compare the area named in the warning with the flood zone on the map.",
              ],
              [
                "route",
                ja ? "避難経路をたどる" : "Trace a practice route",
                ja
                  ? "標準またはシニアモードで避難ルートを開き、近くの避難所を選んで経路を調べます。家族で集合場所を話し合うきっかけにしてください。"
                  : "In Standard or Senior mode, choose a nearby shelter and search for a route. Use it to start a conversation about where your household would meet.",
              ],
              [
                "users",
                ja ? "安否確認を試す" : "Practice a family check-in",
                ja
                  ? "キッズモードで「ぶじだよ」を押して、家族の一覧で表示がどう変わるか一緒に確認します。実際にメッセージは送信されません。"
                  : "Switch to Kids mode and choose “I’m safe”. Watch the status change in the family list together. No message leaves the demo.",
              ],
            ] as const).map(([icon, title, copy], i) => (
              <li key={icon}>
                <div className="guide-symbol">
                  {renderIcon(icon)}
                  <span>0{i + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="forecast-plan">
          <div>
            <p>{ja ? "導入予定" : "Planned feature"}</p>
            <h2>
              {ja
                ? "AIで最大10時間先までの洪水リスクを予測"
                : "AI flood risk forecasts up to 10 hours ahead"}
            </h2>
            <p>
              {ja
                ? "時間ごとの洪水リスクの変化を確認できる機能を導入する予定です。現在、MizuAlertではAIによる洪水予測を提供していません。"
                : "We plan to show how flood risk may change hour by hour. AI forecasts are not yet available in MizuAlert."}
            </p>
          </div>
        </section>
        <section id="community">
          <p className="section-label">
            {ja ? "ご利用プラン" : "Access and pricing"}
          </p>
          <h2>
            {ja
              ? "家庭での練習から、地域の防災訓練まで"
              : "For households and community groups"}
          </h2>
          <div className="plan-options">
            <article>
              <h3>
                {ja ? "個人・ご家庭" : "Individuals and families"}
                <span>{ja ? "無料" : "Free"}</span>
              </h3>
              <p>
                {ja
                  ? "個人の方は無料でご利用いただけます。ご家族で表示モードを切り替えながら、安否確認や避難ルートの確認を練習できます。"
                  : "Personal use is free. Switch between Standard, Senior and Kids modes to practice family check-ins and explore sample routes."}
              </p>
              <button onClick={openDemo}>
                {ja ? "無料デモを試す" : "Try the free demo"}
                {renderIcon("arrow")}
              </button>
            </article>
            <article>
              <h3>
                {ja ? "団体・自治体" : "Organizations"}
                <span>{ja ? "有料・個別見積もり" : "Paid · Custom quote"}</span>
              </h3>
              <p>
                {ja
                  ? "自治会、学校、企業、自治体向けに、地域や組織に合わせたサービスを提供します。参加者の年齢層や地域の課題を伺い、訓練シナリオや画面表示、安否確認の手順をご提案します。"
                  : "We tailor MizuAlert to neighborhood groups, schools, businesses and local governments. Tell us about your participants and local concerns so we can propose training scenarios, screen layouts and check-in procedures."}
              </p>
              <a
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(ja ? "MizuAlert 団体導入のご相談" : "MizuAlert organizational deployment inquiry")}`}
              >
                {ja ? "団体導入・お見積もりのご相談" : "Request a consultation"}
                {renderIcon("arrow")}
              </a>
            </article>
          </div>
        </section>
        <section id="questions">
          <div className="question-inner">
            <div>
              <p className="section-label">
                {ja ? "ご利用ガイド" : "Using MizuAlert"}
              </p>
              <h2>{ja ? "よくある質問" : "Common questions"}</h2>
            </div>
            <div>
              {[
                [
                  ja
                    ? "地図の情報は実際のものですか？"
                    : "Which parts of the map are real?",
                  ja
                    ? "背景地図はOpenStreetMap、雨雲レーダーはRainViewer、避難所は国土地理院のデータです。浸水エリアと警報は訓練用です。避難判断には使用しないでください。"
                    : "OpenStreetMap supplies the base map and RainViewer supplies rainfall radar when available. Shelters come from the Geospatial Information Authority of Japan. Flood zones and warnings are simulated. Do not use this map for evacuation decisions.",
                ],
                [
                  ja
                    ? "登録しなくても試せますか？"
                    : "Can I try the demo without an account?",
                  ja
                    ? "はい。表示モードを選んで「デモを開く」を押してください。デモ中も画面上部からモードを切り替えられます。"
                    : "Yes. Choose a display mode and select “Open demo”. You can switch modes at the top of the dashboard without signing up.",
                ],
                [
                  ja
                    ? "安否確認で家族に連絡できますか？"
                    : "Does checking in notify my family?",
                  ja
                    ? "いいえ。デモ内の家族一覧だけが更新されます。実際の連絡や支援依頼は送信されません。"
                    : "No. Checking in updates the family list in the demo. It does not contact relatives or send a request for assistance.",
                ],
              ].map(([question, answer], index) => (
                <details key={index}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section id="disaster-news">
          <div>
            <p className="section-label">
              {ja ? "外部情報源" : "External sources"}
            </p>
            <h2>
              {ja
                ? "防災情報・災害ニュース"
                : "Disaster news and official updates"}
            </h2>
            <p>
              {ja
                ? "各機関・報道機関のサイトで、最新の発表や地域ごとの状況をご確認ください。"
                : "Open the Japanese-language sources below for current advisories, local conditions and news."}
            </p>
          </div>
          <ul>
            {[
              [
                "https://www.jma.go.jp/bosai/",
                ja ? "気象庁" : "Japan Meteorological Agency",
                ja ? "あなたの街の防災情報" : "Local weather warnings",
              ],
              [
                "https://www.river.go.jp/",
                ja
                  ? "国土交通省"
                  : "Ministry of Land, Infrastructure, Transport and Tourism",
                ja
                  ? "川の防災情報・水位・河川カメラ"
                  : "River levels and cameras",
              ],
              [
                "https://bosai.news.ntv.co.jp/",
                ja ? "日テレ" : "Nippon TV",
                ja ? "気象・防災情報" : "Weather and disaster coverage",
              ],
              [
                "https://weathernews.jp/news/",
                ja ? "ウェザーニュース" : "Weathernews",
                ja
                  ? "大雨・台風などの最新ニュース"
                  : "Heavy rain and typhoon news",
              ],
            ].map(([url, source, topic]) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noreferrer">
                  <span>{source}</span>
                  <strong>{topic}</strong>
                  <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section id="contact">
          <div>
            <h2>{ja ? "お問い合わせ" : "Contact MizuAlert"}</h2>
            <p>
              {ja
                ? "ご質問や使いやすさに関するご意見をお寄せください。緊急通報には対応していません。"
                : "Email us with questions or accessibility feedback. This inbox is for non-emergency inquiries only."}
            </p>
          </div>
          <a href={`mailto:${contactEmail}`}>
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <rect x="2" y="4" width="20" height="16" rx="3" />
              <path d="m3 6 9 7 9-7" />
            </svg>
            {contactEmail}
          </a>
        </section>
        <footer className="public-footer">
          <Watermark />
          <a href="/philosophy">{ja ? "私たちの理念" : "Our philosophy"} ↗</a>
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
              ? "警報と浸水区域は訓練用です。避難所は公開データです。"
              : "Warnings and flood zones are simulated for practice. Shelters are public data."}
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
                ? "デモはこのブラウザ内で動作します。警報、浸水区域、家族の位置は訓練用です。"
                : "The demo stays in this browser. Alerts, flood zones and family locations are simulated."}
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
