import { useEffect, useState } from 'react'

/**
 * The current time as a timestamp, refreshed every `intervalMs`.
 * Components use this instead of calling Date.now() while rendering, so labels
 * like "Time has passed" or "Ended" update on their own and renders stay pure.
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}
