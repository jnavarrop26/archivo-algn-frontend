import { api, ApiError } from '../../shared/api.ts'
import { isBackendConfigured } from '../../shared/supabase.ts'
import { MOCK_USUARIOS } from './mockData.ts'
import { getMockUserId } from './mockSession.ts'
import type { NuevoUsuarioInput, PerfilInput, UsuarioResponse, UsuarioResumen } from './model.ts'

/**
 * Data-access contract (GET/PUT /api/usuarios/me, GET /api/usuarios,
 * GET /api/usuarios/resumen). Swap the mock for fetch calls later.
 */
export interface UsuarioRepository {
  me(): Promise<UsuarioResponse>
  updateMe(input: PerfilInput): Promise<UsuarioResponse>
  /** ADMIN only. */
  list(): Promise<UsuarioResponse[]>
  /** ADMIN only. */
  create(input: NuevoUsuarioInput): Promise<UsuarioResponse>
  resumen(ids: string[]): Promise<UsuarioResumen[]>
}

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

function current(): UsuarioResponse {
  const user = MOCK_USUARIOS.find((u) => u.id === getMockUserId())
  if (!user) throw new Error('Usuario no encontrado')
  return user
}

export const mockUsuarioRepository: UsuarioRepository = {
  me: () => delay(() => ({ ...current() })),
  updateMe: (input) =>
    delay(() => {
      // Shared mock source: `resolveUserName` and avatars read the same array.
      const user = current()
      Object.assign(user, input, { nombre: `${input.nombres} ${input.apellidos}`.trim() })
      return { ...user }
    }),
  list: () => delay(() => MOCK_USUARIOS.map((u) => ({ ...u }))),
  create: ({ nombres, apellidos, email, rol }) =>
    delay(() => {
      if (MOCK_USUARIOS.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        throw new ApiError(409, 'Ya existe una cuenta con ese correo.')
      }
      const user: UsuarioResponse = {
        id: crypto.randomUUID(),
        nombre: `${nombres} ${apellidos}`,
        nombres,
        apellidos,
        email: email.toLowerCase(),
        rol,
        activo: true,
        createdAt: new Date().toISOString(),
      }
      MOCK_USUARIOS.push(user)
      return { ...user }
    }),
  resumen: (ids) =>
    delay(() =>
      MOCK_USUARIOS.filter((u) => ids.includes(u.id)).map(({ id, nombre }) => ({ id, nombre })),
    ),
}

/** Matches `UsuarioService.MAX_RESUMEN_IDS` in the backend. */
const MAX_RESUMEN_IDS = 100

export const httpUsuarioRepository: UsuarioRepository = {
  me: () => api('/usuarios/me'),
  updateMe: (input) => api('/usuarios/me', { method: 'PUT', body: input }),
  list: () => api('/usuarios'),
  create: (input) => api('/usuarios', { method: 'POST', body: input }),
  resumen: async (ids) => {
    const unique = [...new Set(ids)]
    const batches: Promise<UsuarioResumen[]>[] = []
    for (let i = 0; i < unique.length; i += MAX_RESUMEN_IDS) {
      const query = new URLSearchParams({ ids: unique.slice(i, i + MAX_RESUMEN_IDS).join(',') })
      batches.push(api(`/usuarios/resumen?${query}`))
    }
    return (await Promise.all(batches)).flat()
  },
}

export const usuarioRepository: UsuarioRepository = isBackendConfigured
  ? httpUsuarioRepository
  : mockUsuarioRepository
