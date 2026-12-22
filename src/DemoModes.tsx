import type { AccountProfile } from "./auth"
import type { Language } from "./i18n"

export default function DemoModes({
  language,
  value,
  onChange,
}: {
  language: Language
  value: AccountProfile
  onChange: (mode: AccountProfile) => void
}) {
  const ja = language === "ja"
  const options = [
    [
      "standard",
      ja ? "標準" : "Standard",
      ja
        ? "地図、家族の安否、防災リストをまとめて確認。"
        : "Maps, family check-ins and preparation checklists.",
    ],
    [
      "senior",
      ja ? "シニア" : "Senior",
      ja
        ? "大きな文字とボタンで、地図や家族の安否を確認。"
        : "Larger text and controls for maps and family check-ins.",
    ],
    [
      "kids",
      ja ? "キッズ" : "Kids",
      ja
        ? "やさしいことばで、かぞくに「ぶじだよ」とつたえるれんしゅう。"
        : "Simple steps to practice telling family you’re safe.",
    ],
  ] as const
  const selected = value === "accessibility" ? "senior" : value
  return (
    <div className="demo-modes">
      <div
        role="group"
        aria-label={ja ? "デモの表示モード" : "Demo display mode"}
      >
        {options.map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            aria-pressed={selected === mode}
            onClick={() => onChange(mode)}
          >
            {selected === mode && (
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="m3 10 5 5 9-10"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {label}
          </button>
        ))}
      </div>
      <small aria-live="polite">
        {options.find(([mode]) => mode === selected)?.[2]}
      </small>
    </div>
  )
}
