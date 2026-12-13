import { api, ApiError } from '../../shared/api.ts'
import { isBackendConfigured } from '../../shared/supabase.ts'
import { getMockUserId } from '../usuarios/mockSession.ts'
import { canSeeExpediente } from './access.ts'
import { MOCK_ASIGNACIONES, MOCK_DOCUMENTOS, MOCK_EXPEDIENTES } from './mockData.ts'
import type { Documento, Expediente, ExpedienteInput } from './model.ts'

/**
 * Data-access contract (/api/expedientes). The mock is used when the backend
 * is not configured.
 */
export interface ExpedienteRepository {
  list(): Promise<Expediente[]>
  /** `null` when the expediente does not exist or the user cannot see it. */
  getById(id: string): Promise<Expediente | null>
  listDocumentos(expedienteId: string): Promise<Documento[]>
  /** Rejects with `DuplicateRadicadoError` when the radicado already exists. */
  create(input: ExpedienteInput): Promise<Expediente>
  /** ADMIN only: ids of the users that can see the expediente. */
  listAsignados(expedienteId: string): Promise<string[]>
  /** ADMIN only: replaces the assigned set. */
  asignar(expedienteId: string, usuarioIds: string[]): Promise<string[]>
}

export class DuplicateRadicadoError extends Error {
  constructor() {
    super('Radicado duplicado')
  }
}

const LATENCY_MS = 700

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), LATENCY_MS))
}

export const mockExpedienteRepository: ExpedienteRepository = {
  list: () =>
    delay(MOCK_EXPEDIENTES.filter((e) => canSeeExpediente(e.id)).map((e) => ({ ...e }))),
  getById: (id) => {
    const found = MOCK_EXPEDIENTES.find((e) => e.id === id)
    return delay(found && canSeeExpediente(id) ? { ...found } : null)
  },
  listDocumentos: (expedienteId) =>
    delay(
      canSeeExpediente(expedienteId)
        ? MOCK_DOCUMENTOS.filter((d) => d.expedienteId === expedienteId)
        : [],
    ),
  create: (input) =>
    new Promise((resolve, reject) =>
      setTimeout(() => {
        if (MOCK_EXPEDIENTES.some((e) => e.radicado === input.radicado)) {
          reject(new DuplicateRadicadoError())
          return
        }
        const now = new Date().toISOString()
        const created: Expediente = {
          ...input,
          id: crypto.randomUUID(),
          estado: 'ACTIVO',
          createdAt: now,
          updatedAt: now,
        }
        // Shared mock source: the documents feature reads the same array.
        MOCK_EXPEDIENTES.push(created)
        MOCK_ASIGNACIONES[created.id] = [getMockUserId()]
        resolve({ ...created })
      }, LATENCY_MS),
    ),
  listAsignados: (expedienteId) => delay([...mockAsignados(expedienteId)]),
  asignar: (expedienteId, usuarioIds) => {
    MOCK_ASIGNACIONES[expedienteId] = [...new Set(usuarioIds)]
    return delay([...MOCK_ASIGNACIONES[expedienteId]])
  },
}

const mockAsignados = (expedienteId: string) => MOCK_ASIGNACIONES[expedienteId] ?? []

export const httpExpedienteRepository: ExpedienteRepository = {
  list: () => api('/expedientes'),
  getById: async (id) => {
    try {
      return await api<Expediente>(`/expedientes/${encodeURIComponent(id)}`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  },
  listDocumentos: (expedienteId) => api(`/expedientes/${encodeURIComponent(expedienteId)}/documentos`),
  create: async (input) => {
    try {
      return await api<Expediente>('/expedientes', { method: 'POST', body: input })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) throw new DuplicateRadicadoError()
      throw error
    }
  },
  listAsignados: async (expedienteId) =>
    (await api<{ usuarioIds: string[] }>(`/expedientes/${encodeURIComponent(expedienteId)}/asignaciones`)).usuarioIds,
  asignar: async (expedienteId, usuarioIds) =>
    (
      await api<{ usuarioIds: string[] }>(`/expedientes/${encodeURIComponent(expedienteId)}/asignaciones`, {
        method: 'PUT',
        body: { usuarioIds },
      })
    ).usuarioIds,
}

export const expedienteRepository: ExpedienteRepository = isBackendConfigured
  ? httpExpedienteRepository
  : mockExpedienteRepository
