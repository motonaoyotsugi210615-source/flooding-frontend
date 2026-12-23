import { useCallback, useEffect, useRef, useState } from "react"
import { ApiError, loadHelp } from "./auth"
import type { HelpState } from "./auth"

const FAST = 8000 // 親子でつながっているとき
const SLOW = 60000 // まだだれともつながっていないとき

// 助けの知らせを、アプリを開いている間くり返し確認します。
export function useFamilyHelp(signedIn: boolean, linking: boolean) {
  const [state, setState] = useState<HelpState>()
  const [offline, setOffline] = useState(false)
  const turn = useRef(0)

  // 操作の結果を入れます。先に出した古い読み込みの答えは無視します。
  const update = useCallback((next: HelpState) => {
    turn.current++
    setState(next)
    setOffline(false)
  }, [])
  const quick =
    linking || Boolean(state?.parents.length || state?.children.length)

  useEffect(() => {
    if (!signedIn) {
      setState(undefined)
      return
    }
    let stopped = false
    let timer = 0
    async function check() {
      const mine = ++turn.current
      try {
        const next = await loadHelp()
        if (!stopped && mine === turn.current) {
          setState(next)
          setOffline(false)
        }
      } catch (error) {
        if (stopped) return
        setOffline(true)
        // このサーバーにまだ機能がない、またはログインが切れています。
        if (error instanceof ApiError && [401, 404].includes(error.status)) return
      }
      if (!stopped) timer = window.setTimeout(check, quick ? FAST : SLOW)
    }
    check()
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [signedIn, quick])

  return { state, offline, update }
}
