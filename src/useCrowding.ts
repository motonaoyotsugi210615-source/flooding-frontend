import { useCallback, useEffect, useRef, useState } from "react"
import {
  loadEvacuationCounts,
  loadMyEvacuation,
  saveMyEvacuation,
} from "./auth"

const REFRESH = 30000

// 3か所の人数を30秒ごとに読み込みます。取れないときは undefined のままで、0人とは扱いません。
export function useCrowding(ids: string[], signedIn: boolean) {
  const key = ids.join(",")
  const [counts, setCounts] = useState<Record<string, number>>()
  const [mine, setMine] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const latest = useRef(0)

  const refresh = useCallback(async () => {
    if (!key) return
    const turn = ++latest.current
    try {
      const [nextCounts, nextMine] = await Promise.all([
        loadEvacuationCounts(key.split(",")),
        signedIn ? loadMyEvacuation() : null,
      ])
      if (turn !== latest.current) return
      setCounts(nextCounts)
      setMine(nextMine)
      setFailed(false)
    } catch {
      if (turn !== latest.current) return
      setCounts(undefined)
      setFailed(true)
    }
  }, [key, signedIn])

  useEffect(() => {
    setCounts(undefined)
    refresh()
    const timer = window.setInterval(() => {
      if (!document.hidden) refresh()
    }, REFRESH)
    return () => {
      latest.current++
      window.clearInterval(timer)
    }
  }, [refresh])

  async function choose(id: string | null) {
    setSaving(true)
    setSaveFailed(false)
    try {
      await saveMyEvacuation(id)
      await refresh()
    } catch {
      setSaveFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return { counts, mine, failed, saving, saveFailed, choose }
}
