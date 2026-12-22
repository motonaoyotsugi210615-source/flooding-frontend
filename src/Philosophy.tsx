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
        ? "「離れているとき、どうやって無事を伝える？」。家族への連絡や防災リストをきっかけに、家族で集合場所や連絡方法を話し合えるようにします。"
        : "If we’re apart, how will we let each other know we’re safe? A household checklist and a family message give families a place to start talking about meeting points and ways to stay in touch.",
    ],
    [
      ja ? "世代を問わず使いやすく" : "Make room for different needs",
      ja
        ? "一度に地図とリストを見たい人も、大きなボタンで一つずつ操作したい人もいます。標準・シニア・キッズの表示を切り替えて、家族それぞれが自分に合う方法で情報を確認できます。"
        : "One person may want a map and a checklist. Another may prefer one large button at a time. Standard, Senior and Kids modes let each person review information in a way that feels comfortable.",
    ],
    [
      ja ? "情報の出どころを明確に" : "Show the source",
      ja
        ? "雨雲レーダーに観測時刻を示し、気象庁や国土交通省の防災情報へ直接つなぎます。雨量だけから浸水や道路の安全性を判断することはできません。"
        : "We show radar timestamps and link directly to Japanese weather and river authorities. Rainfall alone cannot establish flood conditions or road safety.",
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
              <span>{ja ? "家族で備える。" : "at home."}</span>
            </h1>
            <p>
              {ja
                ? "MizuAlertは、子どもからシニアまで、家族みんなが水害への備えを一緒に進められる環境をつくります。"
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
