/** Meeting / hearing timeline entry (mirrors a future backend entity). */

export const TIPOS_EVENTO = ['REUNION', 'AUDIENCIA'] as const
export type TipoEvento = (typeof TIPOS_EVENTO)[number]

export interface ExpedienteEvento {
  id: string
  expedienteId: string
  tipo: TipoEvento
  titulo: string
  /** ISO-8601 instant. */
  fechaHora: string
  lugar?: string
  notas: string
  /** ISO-8601 instant. */
  createdAt: string
}

export type EventoInput = Pick<ExpedienteEvento, 'tipo' | 'titulo' | 'fechaHora' | 'lugar' | 'notas'>

export const TIPO_LABELS: Record<TipoEvento, string> = {
  REUNION: 'Reunión',
  AUDIENCIA: 'Audiencia',
}

/** Event enriched with the expediente it belongs to (for cross-expediente lists). */
export interface EventoProximo extends ExpedienteEvento {
  radicado: string
  cliente: string
}
