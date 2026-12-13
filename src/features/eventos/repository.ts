import { api } from '../../shared/api.ts'
import { isBackendConfigured } from '../../shared/supabase.ts'
import { canSeeExpediente } from '../expedientes/access.ts'
import { MOCK_EXPEDIENTES } from '../expedientes/mockData.ts'
import { httpExpedienteRepository } from '../expedientes/repository.ts'
import type { EventoInput, EventoProximo, ExpedienteEvento } from './model.ts'

/** Data-access contract. The mock is used when the backend is not configured. */
export interface EventoRepository {
  listByExpediente(expedienteId: string): Promise<ExpedienteEvento[]>
  /** Nearest upcoming event per expediente id. */
  listProximos(now?: number): Promise<Record<string, ExpedienteEvento>>
  /** Upcoming events across the expedientes the user can see, soonest first. */
  listUpcoming(limit: number, now?: number): Promise<EventoProximo[]>
  create(expedienteId: string, input: EventoInput): Promise<ExpedienteEvento>
  update(id: string, input: EventoInput): Promise<ExpedienteEvento>
  remove(id: string): Promise<void>
}

const LATENCY_MS = 500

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

const iso = (days: number, hour: number, minute = 0): string => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

let store: ExpedienteEvento[] = [
  {
    id: 'ev-001',
    expedienteId: '3f6c1a52-8b7e-4d1c-9a21-5e0f7c2d4a01',
    tipo: 'REUNION',
    titulo: 'Reunión inicial con el cliente',
    fechaHora: iso(-120, 10),
    lugar: 'Oficina principal',
    notas: 'Se revisó el contrato de obra.\nEl cliente entregará las actas de avance.',
    createdAt: iso(-125, 9),
  },
  {
    id: 'ev-002',
    expedienteId: '3f6c1a52-8b7e-4d1c-9a21-5e0f7c2d4a01',
    tipo: 'AUDIENCIA',
    titulo: 'Audiencia de conciliación',
    fechaHora: iso(-30, 14, 30),
    lugar: 'Juzgado 12 Civil del Circuito',
    notas: 'No hubo acuerdo. Se fijó fecha para audiencia inicial.',
    createdAt: iso(-60, 11),
  },
  {
    id: 'ev-003',
    expedienteId: '3f6c1a52-8b7e-4d1c-9a21-5e0f7c2d4a01',
    tipo: 'AUDIENCIA',
    titulo: 'Audiencia inicial',
    fechaHora: iso(12, 9),
    lugar: 'Juzgado 12 Civil del Circuito, sala 3',
    notas: 'Preparar pruebas documentales y poder actualizado.',
    createdAt: iso(-28, 16),
  },
  {
    id: 'ev-004',
    expedienteId: '3f6c1a52-8b7e-4d1c-9a21-5e0f7c2d4a01',
    tipo: 'REUNION',
    titulo: 'Preparación de la audiencia',
    fechaHora: iso(5, 15),
    lugar: 'Videollamada',
    notas: '',
    createdAt: iso(-3, 10),
  },
  {
    id: 'ev-005',
    expedienteId: '9b2d4e77-1c3a-4f58-8d6b-2a7e9c10b302',
    tipo: 'REUNION',
    titulo: 'Reunión con herederos',
    fechaHora: iso(-10, 16),
    lugar: 'Notaría 5',
    notas: 'Se acordó la distribución preliminar de bienes.',
    createdAt: iso(-15, 10),
  },
  {
    id: 'ev-006',
    expedienteId: 'f9a7d5e3-6c1b-4a84-ae32-1b4c8d0f3a06',
    tipo: 'REUNION',
    titulo: 'Revisión de reforma estatutaria',
    fechaHora: iso(3, 11),
    lugar: 'Sede de la fundación',
    notas: 'Llevar borrador de estatutos.',
    createdAt: iso(-2, 9),
  },
]

export const mockEventoRepository: EventoRepository = {
  listByExpediente: (expedienteId) =>
    delay(() =>
      canSeeExpediente(expedienteId)
        ? store.filter((e) => e.expedienteId === expedienteId).map((e) => ({ ...e }))
        : [],
    ),

  listProximos: (now = Date.now()) =>
    delay(() => {
      const result: Record<string, ExpedienteEvento> = {}
      for (const e of store) {
        if (new Date(e.fechaHora).getTime() < now || !canSeeExpediente(e.expedienteId)) continue
        const current = result[e.expedienteId]
        if (!current || e.fechaHora < current.fechaHora) result[e.expedienteId] = { ...e }
      }
      return result
    }),

  listUpcoming: (limit, now = Date.now()) =>
    delay(() =>
      store
        .filter((e) => new Date(e.fechaHora).getTime() >= now && canSeeExpediente(e.expedienteId))
        .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))
        .slice(0, limit)
        .map((e) => {
          const expediente = MOCK_EXPEDIENTES.find((x) => x.id === e.expedienteId)
          return {
            ...e,
            radicado: expediente?.radicado ?? '',
            cliente: expediente?.cliente ?? '',
          }
        }),
    ),

  create: (expedienteId, input) =>
    delay(() => {
      const evento: ExpedienteEvento = {
        ...input,
        id: crypto.randomUUID(),
        expedienteId,
        createdAt: new Date().toISOString(),
      }
      store = [...store, evento]
      return { ...evento }
    }),

  update: (id, input) =>
    delay(() => {
      const existing = store.find((e) => e.id === id)
      if (!existing) throw new Error('Evento no encontrado')
      const updated = { ...existing, ...input }
      store = store.map((e) => (e.id === id ? updated : e))
      return { ...updated }
    }),

  remove: (id) =>
    delay(() => {
      store = store.filter((e) => e.id !== id)
    }),
}

/** The backend sends `null` for empty optional fields. */
type EventoDto = Omit<ExpedienteEvento, 'lugar' | 'notas'> & {
  lugar: string | null
  notas: string | null
}

const toEvento = ({ lugar, notas, ...evento }: EventoDto): ExpedienteEvento => ({
  ...evento,
  lugar: lugar ?? undefined,
  notas: notas ?? '',
})

/**
 * Upcoming events of every visible expediente, soonest first. The backend has no
 * cross-expediente endpoint yet, so this costs one request per expediente.
 */
async function fetchUpcoming(now: number): Promise<EventoProximo[]> {
  const expedientes = await httpExpedienteRepository.list()
  const grouped = await Promise.all(
    expedientes.map(async ({ id, radicado, cliente }) =>
      (await httpEventoRepository.listByExpediente(id)).map((e) => ({ ...e, radicado, cliente })),
    ),
  )
  return grouped
    .flat()
    .filter((e) => Date.parse(e.fechaHora) >= now)
    .sort((a, b) => Date.parse(a.fechaHora) - Date.parse(b.fechaHora))
}

export const httpEventoRepository: EventoRepository = {
  listByExpediente: async (expedienteId) =>
    (await api<EventoDto[]>(`/expedientes/${encodeURIComponent(expedienteId)}/eventos`)).map(toEvento),
  listProximos: async (now = Date.now()) => {
    const result: Record<string, ExpedienteEvento> = {}
    for (const e of await fetchUpcoming(now)) result[e.expedienteId] ??= e
    return result
  },
  listUpcoming: async (limit, now = Date.now()) => (await fetchUpcoming(now)).slice(0, limit),
  create: async (expedienteId, input) =>
    toEvento(
      await api<EventoDto>(`/expedientes/${encodeURIComponent(expedienteId)}/eventos`, {
        method: 'POST',
        body: input,
      }),
    ),
  update: async (id, input) =>
    toEvento(await api<EventoDto>(`/eventos/${encodeURIComponent(id)}`, { method: 'PUT', body: input })),
  remove: (id) => api(`/eventos/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const eventoRepository: EventoRepository = isBackendConfigured
  ? httpEventoRepository
  : mockEventoRepository
