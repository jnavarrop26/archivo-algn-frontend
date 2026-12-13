import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PerfilInput, UsuarioResponse } from './model.ts'
import { ApiError } from '../../shared/api.ts'
import { authRepository, type Credentials } from '../auth/repository.ts'
import { getMockUserId, setMockUserId } from './mockSession.ts'
import { usuarioRepository } from './repository.ts'

type State =
  | { status: 'anonymous' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; user: UsuarioResponse }

interface CurrentUserValue {
  state: State
  retry: () => void
  updateProfile: (input: PerfilInput) => Promise<void>
  signIn: (credentials: Credentials) => Promise<void>
  signOut: () => Promise<void>
  /** Mock only (development role switcher): sign in as another mock user. */
  switchMockUser: (userId: string) => Promise<void>
}

const CurrentUserContext = createContext<CurrentUserValue | null>(null)

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function restore(): Promise<State> {
      if (!(await authRepository.hasSession())) return { status: 'anonymous' }
      try {
        return { status: 'ready', user: await usuarioRepository.me() }
      } catch (error) {
        // The account lost access: end the session instead of offering a retry.
        if (!(error instanceof ApiError && error.status === 403)) throw error
        await authRepository.signOut()
        return { status: 'anonymous' }
      }
    }
    restore()
      .then((next) => {
        if (!cancelled) setState(next)
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  useEffect(() => authRepository.onSignedOut(() => setState({ status: 'anonymous' })), [])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  const updateProfile = useCallback(async (input: PerfilInput) => {
    const user = await usuarioRepository.updateMe(input)
    setState({ status: 'ready', user })
  }, [])

  const signIn = useCallback(async (credentials: Credentials) => {
    const user = await authRepository.signIn(credentials)
    setState({ status: 'ready', user })
  }, [])

  const signOut = useCallback(async () => {
    await authRepository.signOut()
    setState({ status: 'anonymous' })
  }, [])

  const switchMockUser = useCallback(async (userId: string) => {
    const previousId = getMockUserId()
    setMockUserId(userId)
    try {
      const user = await usuarioRepository.me()
      setState({ status: 'ready', user })
    } catch (error) {
      setMockUserId(previousId)
      throw error
    }
  }, [])

  const value = useMemo(
    () => ({ state, retry, updateProfile, signIn, signOut, switchMockUser }),
    [state, retry, updateProfile, signIn, signOut, switchMockUser],
  )
  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrentUser(): CurrentUserValue {
  const ctx = useContext(CurrentUserContext)
  if (!ctx) throw new Error('useCurrentUser must be used inside CurrentUserProvider')
  return ctx
}
