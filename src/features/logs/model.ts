/** The two log families, with the codes of the backend's `TipoLog`. */
export const TIPOS_LOG = ['TRANSACCIONAL', 'SERVIDOR'] as const
export type TipoLog = (typeof TIPOS_LOG)[number]

export const TIPO_LOG_LABELS: Record<TipoLog, string> = {
  TRANSACCIONAL: 'Transaccionales',
  SERVIDOR: 'Servidor',
}

export const NIVELES = ['ERROR', 'WARN', 'INFO'] as const

/** `GET /api/logs/{tipo}`: absent values arrive as `null`. */
export interface LogEntrada {
  fecha: string
  nivel: string | null
  accion: string | null
  usuarioId: string | null
  rol: string | null
  ip: string | null
  cliente: string | null
  requestId: string | null
  metodo: string | null
  ruta: string | null
  recurso: string | null
  recursoId: string | null
  origen: string | null
  mensaje: string | null
  /** Stack trace (server) or JSON data (transactional). */
  detalle: string | null
}

export interface LogPagina {
  entradas: LogEntrada[]
  total: number
  pagina: number
  tamano: number
}

export interface ArchivoLog {
  clave: string
  tamano: number
  modificado: string
}

export interface LogFiltro {
  tipo: TipoLog
  /** `yyyy-MM-dd`. */
  fecha: string
  busqueda: string
  nivel: string
  /** Zero-based. */
  pagina: number
}
