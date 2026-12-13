import { useCallback, useEffect, useRef, useState } from 'react'

/** A status message that clears itself; a newer message restarts the timer. */
export function useTransientMessage(durationMs = 4000) {
  const [message, setMessage] = useState('')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const announce = useCallback(
    (next: string) => {
      window.clearTimeout(timer.current)
      setMessage(next)
      timer.current = window.setTimeout(() => setMessage(''), durationMs)
    },
    [durationMs],
  )

  return [message, announce] as const
}
