import { useCallback, useEffect, useRef, useState } from 'react'

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T }

/** Default polling period: keeps every open screen consistent with what other users change. */
export const POLL_INTERVAL_MS = 30_000

/**
 * Runs `load` on mount and whenever it changes. `load` must be referentially stable.
 * While the data is on screen it is silently reloaded every `pollMs` (pass `false` to disable),
 * only when the tab is visible, and the UI re-renders only if something actually changed.
 */
export function useAsync<T>(load: () => Promise<T>, { pollMs = POLL_INTERVAL_MS }: { pollMs?: number | false } = {}) {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' })
  // Only the latest request may update the state; older or unmounted ones are dropped.
  const requestRef = useRef(0)

  /** Reloads in place, keeping the current data on screen until the new one arrives. */
  const refresh = useCallback(async () => {
    const request = ++requestRef.current
    try {
      const data = await load()
      if (request === requestRef.current) setState({ status: 'ready', data })
    } catch {
      if (request === requestRef.current) setState({ status: 'error' })
    }
  }, [load])

  /** Background reload: errors are ignored (the data on screen stays) and equal data is dropped. */
  const poll = useCallback(async () => {
    const request = ++requestRef.current
    try {
      const data = await load()
      if (request !== requestRef.current) return
      setState((prev) =>
        prev.status === 'ready' && JSON.stringify(prev.data) === JSON.stringify(data)
          ? prev
          : { status: 'ready', data },
      )
    } catch {
      /* Keep showing the last good data; the next tick tries again. */
    }
  }, [load])

  const cancel = useCallback(() => {
    requestRef.current++
  }, [])

  useEffect(() => {
    // Subscribing to the async data source; state is set when the promise settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh()
    return cancel
  }, [refresh, cancel])

  const ready = state.status === 'ready'
  useEffect(() => {
    if (pollMs === false || !ready) return
    let last = Date.now()
    const tick = () => {
      if (document.hidden) return
      last = Date.now()
      void poll()
    }
    const timer = window.setInterval(tick, pollMs)
    // Coming back to the tab after a long time: refresh right away instead of waiting.
    const onVisible = () => {
      if (!document.hidden && Date.now() - last >= pollMs) tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [pollMs, ready, poll])

  /** Reloads showing the loading state again. */
  const retry = useCallback(() => {
    setState({ status: 'loading' })
    void refresh()
  }, [refresh])

  /** Changes the loaded data locally; ignored while loading or failed. */
  const update = useCallback((change: (data: T) => T) => {
    setState((prev) => (prev.status === 'ready' ? { status: 'ready', data: change(prev.data) } : prev))
  }, [])

  return { state, retry, refresh, update }
}
