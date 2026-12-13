import { ApiError } from '../../shared/api.ts'
import { supabase } from '../../shared/supabase.ts'
import { MOCK_USUARIOS } from '../usuarios/mockData.ts'
import { clearMockSession, hasMockSession, setMockUserId } from '../usuarios/mockSession.ts'
import type { UsuarioResponse } from '../usuarios/model.ts'
import { httpUsuarioRepository } from '../usuarios/repository.ts'

export interface Credentials {
  email: string
  password: string
}

/** Wrong email/password, or a deactivated account. Deliberately indistinguishable. */
export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid credentials')
    this.name = 'InvalidCredentialsError'
  }
}

/** Valid Supabase credentials, but no active user for them in the backend. */
export class AccessDeniedError extends Error {
  constructor() {
    super('Access denied')
    this.name = 'AccessDeniedError'
  }
}

/** Authentication contract. The backend validates the Supabase JWT. */
export interface AuthRepository {
  signIn(credentials: Credentials): Promise<UsuarioResponse>
  signOut(): Promise<void>
  hasSession(): Promise<boolean>
  /**
   * Emails a password-reset link. Resolves the same way whether or not the address exists,
   * so the form cannot be used to discover which emails are registered.
   */
  requestPasswordReset(email: string): Promise<void>
  /** Sets a new password for the recovery session opened from the emailed link, then signs out. */
  updatePassword(password: string): Promise<void>
  /** Changes the signed-in user's password after checking the current one. Keeps the session. */
  changePassword(email: string, current: string, next: string): Promise<void>
  /** Notifies when the session ends on its own (expired, or closed in another tab). */
  onSignedOut(listener: () => void): () => void
}

/** Password accepted for every active mock user. */
export const MOCK_PASSWORD = 'demo1234'

const LATENCY_MS = 600

function delay<T>(produce: () => T): Promise<T> {
  return new Promise((resolve, reject) =>
    setTimeout(() => {
      try {
        resolve(produce())
      } catch (error) {
        reject(error)
      }
    }, LATENCY_MS),
  )
}

export const mockAuthRepository: AuthRepository = {
  signIn: ({ email, password }) =>
    delay(() => {
      const normalized = email.trim().toLowerCase()
      const user = MOCK_USUARIOS.find((u) => u.email.toLowerCase() === normalized)
      if (!user || !user.activo || password !== MOCK_PASSWORD) throw new InvalidCredentialsError()
      setMockUserId(user.id)
      return { ...user }
    }),
  signOut: () => delay(() => clearMockSession()),
  hasSession: () => Promise.resolve(hasMockSession()),
  requestPasswordReset: () => delay(() => undefined),
  updatePassword: () => delay(() => undefined),
  changePassword: (_email, current) =>
    delay(() => {
      if (current !== MOCK_PASSWORD) throw new InvalidCredentialsError()
    }),
  onSignedOut: () => () => {},
}

function supabaseAuthRepository({ auth }: NonNullable<typeof supabase>): AuthRepository {
  const signOut = async () => {
    const { error } = await auth.signOut({ scope: 'local' })
    if (error) throw error
  }

  return {
    signIn: async ({ email, password }) => {
      const { error } = await auth.signInWithPassword({ email, password })
      if (error) throw error.code === 'invalid_credentials' ? new InvalidCredentialsError() : error
      try {
        return await httpUsuarioRepository.me()
      } catch (cause) {
        await signOut()
        throw cause instanceof ApiError && cause.status === 403 ? new AccessDeniedError() : cause
      }
    },
    signOut,
    hasSession: async () => (await auth.getSession()).data.session !== null,
    requestPasswordReset: async (email) => {
      const { error } = await auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/restablecer`,
      })
      // Unknown addresses are not an error for Supabase; only throttling or outages are.
      if (error) throw error
    },
    updatePassword: async (password) => {
      const { error } = await auth.updateUser({ password })
      if (error) throw error
      await signOut()
    },
    changePassword: async (email, current, next) => {
      const check = await auth.signInWithPassword({ email, password: current })
      if (check.error) throw check.error.code === 'invalid_credentials' ? new InvalidCredentialsError() : check.error
      const { error } = await auth.updateUser({ password: next })
      if (error) throw error
    },
    onSignedOut: (listener) => {
      const { data } = auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') listener()
      })
      return () => data.subscription.unsubscribe()
    },
  }
}

export const authRepository: AuthRepository = supabase
  ? supabaseAuthRepository(supabase)
  : mockAuthRepository
