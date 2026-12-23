import { useEffect, useState } from "react"
import {
  answerHelp,
  endHelp,
  linkParent,
  makeLinkCode,
  sendHelp,
  sendHelpLocation,
  unlinkFamily,
} from "./auth"
import type { HelpShelter, HelpState } from "./auth"
import type { Language } from "./i18n"
import { loadShelters, nearestShelters } from "./shelters"
import "./family.css"

type Update = (state: HelpState) => void
type Child = HelpState["children"][number]

// 子どもの画面:おうちの人への知らせと、その返事。
export function KidHelp({
  state,
  update,
  language,
  onMeet,
}: {
  state?: HelpState
  update: Update
  language: Language
  onMeet: (shelter: HelpShelter) => void
}) {
  const ja = language === "ja"
  const [failed, setFailed] = useState(false)
  const [sending, setSending] = useState(false)
  const [now, setNow] = useState(Date.now())
  const mine = state?.mine
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000)
    return () => window.clearInterval(timer)
  }, [])

  async function call() {
    setSending(true)
    setFailed(false)
    try {
      // 場所を待たずに、まず知らせます。場所は分かりしだい足します。
      update(await sendHelp())
      navigator.geolocation?.getCurrentPosition(
        ({ coords }) => {
          sendHelpLocation(coords.latitude, coords.longitude, Math.round(coords.accuracy))
            .then(update)
            .catch(() => {})
        },
        () => {},
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 },
      )
    } catch {
      setFailed(true)
    } finally {
      setSending(false)
    }
  }

  if (!state?.parents.length)
    return (
      <p className="kid-status">
        {ja
          ? "おうちの ひとには まだ つながって いないよ。"
          : "No parent is linked yet."}
      </p>
    )
  if (!mine)
    return (
      <>
        {failed && (
          <p className="kid-status kid-bad" role="alert">
            {ja
              ? "しらせられなかったよ。もういちど おすか、119に でんわしてね。"
              : "The alert was not sent. Try again or call 119."}
          </p>
        )}
        <button className="kid-call" disabled={sending} onClick={call}>
          {sending
            ? ja ? "しらせています…" : "Sending…"
            : ja ? "おうちの ひとを よぶ" : "Call my parent"}
        </button>
      </>
    )
  const late = !mine.answer && now - mine.createdAt > 60000
  return (
    <div className="kid-status" role="status">
      {mine.answer === "pickup" ? (
        <p>
          {ja
            ? `${mine.parentName ?? "おうちの ひと"}さんが むかえに いくよ。あんぜんなら そこで まってね。みずが きたら たかい ところへ にげてね。`
            : `${mine.parentName ?? "Your parent"} is coming. Stay where you are if it is safe. If water comes, go somewhere higher.`}
        </p>
      ) : mine.answer === "meet" && mine.shelter ? (
        <>
          <p>
            {ja
              ? `「${mine.shelter.name}」で あおうね。`
              : `Meet at ${mine.shelter.name}.`}
          </p>
          <button className="kid-call" onClick={() => onMeet(mine.shelter!)}>
            {ja ? "みちを みる" : "Show the way"}
          </button>
        </>
      ) : late ? (
        <p className="kid-bad">
          {ja
            ? "まだ へんじが ないよ。こまっていたら 119に でんわしてね。"
            : "No answer yet. If you need help, call 119."}
        </p>
      ) : (
        <p>
          {ja
            ? "おうちの ひとの アプリに おくったよ。へんじを まっているよ。"
            : "Sent to your parent's app. Waiting for an answer."}
        </p>
      )}
      {failed && <p className="kid-bad">{ja ? "うまく いかなかったよ。" : "That didn't work."}</p>}
      <button
        className="kid-cancel"
        onClick={() => {
          setFailed(false)
          endHelp().then(update).catch(() => setFailed(true))
        }}
      >
        {ja ? "もう だいじょうぶ" : "I'm OK now"}
      </button>
    </div>
  )
}

// 保護者の画面:子どもからの知らせ。
export function ParentAlert({
  item,
  update,
  language,
  onPlan,
}: {
  item: Child
  update: Update
  language: Language
  onPlan: (answer: "pickup" | "meet", shelter?: HelpShelter) => void
}) {
  const ja = language === "ja"
  const help = item.help!
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState("")
  const located = help.latitude !== null && help.longitude !== null

  async function answer(kind: "pickup" | "meet") {
    setBusy(true)
    setProblem("")
    try {
      let shelter: HelpShelter | undefined
      if (located) {
        // 避難所が読めなくても、「迎えに行く」の返事は止めません。
        const list = await loadShelters([help.latitude!, help.longitude!]).catch(() => undefined)
        const near = list && nearestShelters([help.latitude!, help.longitude!], list)[0]
        if (near)
          shelter = { id: near.id, name: near.name, address: near.address, lat: near.lat, lng: near.lng }
      }
      if (kind === "meet" && !shelter) {
        setProblem(ja ? "近くの避難所が見つかりません。迎えに行くか、119に電話してください。" : "No shelter was found nearby. Pick up your child or call 119.")
        return
      }
      update(await answerHelp(item.id, kind, shelter))
      if (!located)
        setProblem(
          ja
            ? "迎えに行くと伝えました。子どもの場所が届いたら、もう一度「迎えに行く」を押すと経路が出ます。"
            : "We told your child you are coming. When their location arrives, press Pick up again for a route.",
        )
      onPlan(kind, shelter)
    } catch {
      setProblem(ja ? "返事を送れませんでした。もう一度押してください。" : "Your answer was not sent. Try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="parent-alert" role="alert">
      <h2>{ja ? `${item.name}さんが助けを求めています` : `${item.name} needs help`}</h2>
      <p>
        {new Date(help.createdAt).toLocaleTimeString(ja ? "ja-JP" : "en-US", { hour: "2-digit", minute: "2-digit" })}
        {" · "}
        {located
          ? ja ? `場所が分かりました（誤差 約${help.accuracy ?? "?"} m）` : `Location found (within about ${help.accuracy ?? "?"} m)`
          : ja ? "場所はまだ分かりません" : "Location not known yet"}
      </p>
      {help.answer && (
        <p>
          <strong>
            {help.answer === "pickup"
              ? ja ? `${help.parentName ?? ""}さんが迎えに行くと伝えました` : `${help.parentName ?? "A parent"} is going to pick them up`
              : ja ? `避難所で会うと伝えました：${help.shelter?.name}` : `Meeting at ${help.shelter?.name}`}
          </strong>
        </p>
      )}
      {problem && <p className="parent-problem">{problem}</p>}
      <div className="parent-actions">
        <button disabled={busy} onClick={() => answer("pickup")}>
          {ja ? "迎えに行く" : "Pick up my child"}
        </button>
        <button disabled={busy || !located} onClick={() => answer("meet")}>
          {ja ? "避難所で会う" : "Meet at the shelter"}
        </button>
        <a href="tel:119">{ja ? "119に電話" : "Call 119"}</a>
        <button
          className="parent-end"
          disabled={busy}
          onClick={() =>
            endHelp(item.id)
              .then(update)
              .catch(() => setProblem(ja ? "終了できませんでした。" : "Could not end this alert."))
          }
        >
          {ja ? "会えたので終了" : "We're together. End."}
        </button>
      </div>
    </section>
  )
}

// 「家族」のページ:親子をつなぐ番号。
export function FamilyLink({
  state,
  update,
  offline,
  signedIn,
  kids,
  language,
  onLinking,
}: {
  state?: HelpState
  update: Update
  offline: boolean
  signedIn: boolean
  kids: boolean
  language: Language
  onLinking: (active: boolean) => void
}) {
  const ja = language === "ja"
  const [code, setCode] = useState("")
  const [typed, setTyped] = useState("")
  const [problem, setProblem] = useState("")
  const people = kids ? state?.parents : state?.children
  const count = state?.children.length ?? 0

  // 子どもがつながったら、使い終わった番号を消します。
  useEffect(() => {
    setCode("")
    onLinking(false)
  }, [count, onLinking])

  function run(task: Promise<HelpState>, message: string) {
    setProblem("")
    task.then((next) => { update(next); setTyped("") }).catch(() => setProblem(message))
  }

  return (
    <section className="card family-link">
      <h2>{kids ? (ja ? "おうちの ひとと つなぐ" : "Link my parent") : ja ? "子どもとつなぐ" : "Link my child"}</h2>
      {!signedIn ? (
        <p>{kids && ja ? "デモでは つかえません。アカウントで ログインしてね。" : ja ? "デモでは使えません。ログインすると、子どもの「たすけを よぶ」が届きます。" : "Not available in the demo. Sign in to use this."}</p>
      ) : !state ? (
        <p>{offline ? (ja ? "今は使えません。サーバーにつながりません。" : "Not available. The server can't be reached.") : ja ? "読み込んでいます…" : "Loading…"}</p>
      ) : (
        <>
          <p>
            {kids
              ? ja ? "おうちの ひとの がめんに でた 6けたの ばんごうを いれてね。「たすけを よぶ」を おすと、おうちの ひとに ばしょが とどくよ。" : "Enter the 6-digit code from your parent. When you press Get help, your parent sees where you are."
              : ja ? "番号を作り、子どものスマホ（キッズモード）の「家族」のページで入れてください。子どもが「たすけを よぶ」を押すと、あなたにだけ場所が届きます。" : "Make a code and enter it on your child's phone (Kids mode, Family page). Only you get their location when they ask for help."}
          </p>
          {people?.map((person) => (
            <div className="family-link-row" key={person.id}>
              <strong>{person.name}</strong>
              <button onClick={() => run(unlinkFamily(person.id), ja ? "解除できませんでした。" : "Could not unlink.")}>
                {kids && ja ? "つながりを けす" : ja ? "つながりを解除" : "Unlink"}
              </button>
            </div>
          ))}
          {kids ? (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                run(linkParent(typed), ja ? "つながらなかったよ。ばんごうを たしかめてね。" : "That didn't work. Check the code.")
              }}
            >
              <input
                value={typed}
                onChange={(event) => setTyped(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="off"
                aria-label={ja ? "6けたの ばんごう" : "6-digit code"}
                placeholder="000000"
              />
              <button disabled={typed.length !== 6}>{ja ? "つなぐ" : "Link"}</button>
            </form>
          ) : code ? (
            <p className="link-code" role="status">
              <strong>{code}</strong>
              <small>{ja ? "10分間、1回だけ使えます。子ども以外に見せないでください。" : "Works once, for 10 minutes. Only show it to your child."}</small>
            </p>
          ) : (
            <button
              className="primary-button"
              onClick={() => {
                setProblem("")
                makeLinkCode()
                  .then((result) => { setCode(result.code); onLinking(true) })
                  .catch(() => setProblem(ja ? "番号を作れませんでした。" : "Could not make a code."))
              }}
            >
              {ja ? "番号を作る" : "Make a code"}
            </button>
          )}
          {problem && <p className="parent-problem" role="alert">{problem}</p>}
        </>
      )}
    </section>
  )
}
