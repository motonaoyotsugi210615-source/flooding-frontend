export default function Watermark() {
  return (
    <span className="watermark">
      <svg width="37" height="42" viewBox="0 0 40 44" aria-hidden="true">
        <path
          fill="#0964ed"
          d="M20 1C17 6 3 19 3 26a17 17 0 1 0 34 0C37 18 23 6 20 1"
        />
        <path fill="#54dcff" d="M4 24Q11 17 21 24T36 23Q35 38 20 38T4 24" />
        <path fill="white" d="M3 26Q10 20 19 26T37 24V28Q29 36 19 30T4 30Z" />
      </svg>
      <span>MizuAlert</span>
    </span>
  )
}
