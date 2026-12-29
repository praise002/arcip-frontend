import { useEffect, useState } from 'react'

type Initial = { since: number; seconds: number }

/**
 * A countdown in whole seconds. `start(n)` begins one; `initial` begins partway through, from the
 * time something was sent, so a reload does not restart it.
 */
export function useCooldown(initial?: Initial) {
  const [until, setUntil] = useState(() => (initial ? initial.since + initial.seconds * 1000 : 0))
  const [now, setNow] = useState(() => Date.now())
  const remaining = Math.max(0, Math.ceil((until - now) / 1000))
  const running = until > now

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(timer)
  }, [running])

  function start(seconds: number) {
    const current = Date.now()
    setNow(current)
    setUntil(current + seconds * 1000)
  }

  return { remaining, start }
}
