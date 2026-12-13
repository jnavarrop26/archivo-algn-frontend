import { api } from '../../shared/api.ts'
import { isBackendConfigured } from '../../shared/supabase.ts'
import type { ArchivoLog, LogEntrada, LogFiltro, LogPagina, TipoLog } from './model.ts'

export const PAGE_SIZE = 25

/** ADMIN only, enforced by the backend. */
export interface LogRepository {
  consultar(filtro: LogFiltro): Promise<LogPagina>
  /** Files kept in the bucket, newest first. */
  archivos(tipo: TipoLog): Promise<ArchivoLog[]>
  /** Short-lived link that downloads one of those files. */
  enlace(tipo: TipoLog, clave: string): Promise<string>
}

const vacia: LogEntrada = {
  fecha: '',
  nivel: null,
  accion: null,
  usuarioId: null,
  rol: null,
  ip: null,
  cliente: null,
  requestId: null,
  metodo: null,
  ruta: null,
  recurso: null,
  recursoId: null,
  origen: null,
  mensaje: null,
  detalle: null,
}

export const mockLogRepository: LogRepository = {
  consultar: async ({ tipo, pagina }) => {
    const fecha = new Date().toISOString()
    const entradas: LogEntrada[] =
      tipo === 'SERVIDOR'
        ? [{ ...vacia, fecha, nivel: 'INFO', origen: 'ACCESS', mensaje: 'GET /api/expedientes -> 200 (12 ms)' }]
        : [{ ...vacia, fecha, accion: 'EXPEDIENTE_CONSULTADO', cliente: 'web Chrome/Linux', ruta: '/api/expedientes' }]
    return { entradas: pagina === 0 ? entradas : [], total: entradas.length, pagina, tamano: PAGE_SIZE }
  },
  archivos: async () => [],
  enlace: async () => {
    throw new Error('La descarga no está disponible con datos de prueba.')
  },
}

export const httpLogRepository: LogRepository = {
  consultar: ({ tipo, fecha, busqueda, nivel, pagina }) => {
    const query = new URLSearchParams({ fecha, busqueda, nivel, pagina: String(pagina), tamano: String(PAGE_SIZE) })
    return api(`/logs/${tipo}?${query}`)
  },
  archivos: (tipo) => api(`/logs/${tipo}/archivos`),
  enlace: async (tipo, clave) =>
    (await api<{ url: string }>(`/logs/${tipo}/enlace?${new URLSearchParams({ clave })}`)).url,
}

export const logRepository: LogRepository = isBackendConfigured ? httpLogRepository : mockLogRepository
