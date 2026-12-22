import { useEffect, useState } from "react"
import Watermark from "./Watermark"
import { readLanguage, saveLanguage } from "./i18n"

export default function Philosophy() {
  const [language, setLanguage] = useState(readLanguage)
  const ja = language === "ja"
  const title = ja ? "私たちの理念" : "Our philosophy"
  useEffect(() => {
    document.title = title + " · MizuAlert"
  }, [title])

  const principles = [
    [
      ja ? "家族の会話から始める" : "Start with a conversation",
      ja
        ? "「離れているとき、どうやって無事を伝える？」。訓練用の地図や安否確認をきっかけに、家族で集合場所や連絡方法を話し合えるようにします。"
        : "If we’re apart, how will we let each other know we’re safe? A practice map and a sample check-in give families a place to start talking about meeting points and ways to stay in touch.",
    ],
    [
      ja ? "同じ練習を、それぞれのペースで" : "Make room for different needs",
      ja
        ? "一度に地図とリストを見たい人も、大きなボタンで一つずつ操作したい人もいます。標準・シニア・キッズの表示を切り替えて、家族それぞれが自分のペースで練習できます。"
        : "One person may want a map and a checklist. Another may prefer one large button at a time. Standard, Senior and Kids modes let each person practice in a way that feels comfortable.",
    ],
    [
      ja ? "訓練と実際の情報を区別する" : "Be clear about what’s simulated",
      ja
        ? "地図上の浸水区域、避難所、経路、警報は訓練用です。安否確認や支援依頼は実際には送信されません。デモを避難の判断に使わないでください。"
        : "Flood zones, shelters, routes and warnings in MizuAlert are practice examples. Check-ins and requests for help do not send messages. Do not use the demo to make evacuation decisions.",
    ],
  ]
  return (
    <div className="welcome philosophy" lang={language}>
      <div className="public-home">
        <header>
          <a href="/">
            <Watermark />
          </a>
          <div className="water-actions">
            <button
              onClick={() => {
                const next = ja ? "en" : "ja"
                setLanguage(next)
                saveLanguage(next)
              }}
            >
              {ja ? "English" : "日本語"}
            </button>
            <a className="login-link" href="/">
              {ja ? "ホーム" : "Home"}
            </a>
          </div>
        </header>
      </div>
      <main>
        <section className="mission">
          <div>
            <p>{title}</p>
            <h1>
              {ja ? "もしもの前に、" : "A family plan starts"}
              <br />
              <span>{ja ? "家族で練習を。" : "with practice."}</span>
            </h1>
            <p>
              {ja
                ? "MizuAlertは、子どもからシニアまで、家族みんなが水害への備えを一緒に練習できる場をつくります。"
                : "We’re building MizuAlert so that every generation in a household can take part in preparing for floods."}
            </p>
          </div>
          <svg viewBox="0 0 540 460" aria-hidden="true" fill="none">
            {Array.from({ length: 32 }, (_, i) => (
              <ellipse
                key={i}
                cx="270"
                cy={280 - i * 3}
                rx={28 + i * 8}
                ry={9 + i * 4.4}
                stroke="#81e5f1"
                strokeOpacity={0.85 - i * 0.022}
                transform={`rotate(${-10 + i * 0.6} 270 240)`}
              />
            ))}
          </svg>
        </section>
        <section className="principles">
          {principles.map(([heading, body], i) => (
            <article key={i}>
              <span aria-hidden="true">0{i + 1}</span>
              <h2>{heading}</h2>
              <p>{body}</p>
            </article>
          ))}
        </section>
      </main>
      <footer className="public-footer">
        <div>
          <span>Founder</span>
          <strong lang="ja">代継統直</strong>
          <span lang="ja">（よつぎもとなお）</span>
        </div>
        <a href="mailto:mizualertjapan@gmail.com">mizualertjapan@gmail.com ↗</a>
      </footer>
    </div>
  )
}
