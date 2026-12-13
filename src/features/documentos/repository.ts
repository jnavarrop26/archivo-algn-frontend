import { api, ApiError } from '../../shared/api.ts'
import { isBackendConfigured } from '../../shared/supabase.ts'
import { getMockUserId } from '../usuarios/mockSession.ts'
import { MOCK_DOCUMENTOS, MOCK_EXPEDIENTES } from '../expedientes/mockData.ts'
import type { ClasificacionExpediente, Documento, Expediente, TipoDocumento } from '../expedientes/model.ts'
import { canSeeExpediente } from '../expedientes/access.ts'
import { httpExpedienteRepository } from '../expedientes/repository.ts'
import { resolveUserName } from '../usuarios/mockData.ts'
import { httpUsuarioRepository } from '../usuarios/repository.ts'

export interface DocumentoItem extends Documento {
  /** Resolved display name of `subidoPor`. */
  subidoPorNombre: string
}

export interface DocumentoReciente extends DocumentoItem {
  radicado: string
}

export interface ExpedienteConDocumentos {
  expediente: Expediente
  documentos: DocumentoItem[]
}

/**
 * Data-access contract: documents grouped by expediente. The mock reuses the
 * expediente mock data and is used when the backend is not configured.
 */
export interface DocumentoRepository {
  listGroupedByExpediente(): Promise<ExpedienteConDocumentos[]>
  /** `null` when the expediente does not exist or the user cannot see it. */
  getByExpediente(expedienteId: string): Promise<ExpedienteConDocumentos | null>
  /** Latest uploads across the expedientes the user can see. */
  listRecientes(limit: number): Promise<DocumentoReciente[]>
  /** The backend names the file: radicado, date, tipo, the user's `nombre` and a consecutivo. */
  upload(
    expedienteId: string,
    file: File,
    tipo: TipoDocumento,
    categoria: ClasificacionExpediente,
    nombre: string,
    /** Without it, a file already in the expediente is rejected with an `ApiError` 409. */
    confirmarDuplicado?: boolean,
  ): Promise<void>
  /** Soft delete: the document stops showing; only ADMIN and ABOGADO may do it. */
  remove(documentoId: string): Promise<void>
  /** Short-lived link that downloads the file. */
  getDownloadUrl(documentoId: string): Promise<string>
  /** Short-lived link the browser displays (PDF and images only). */
  getPreviewUrl(documentoId: string): Promise<string>
}

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

const LATENCY_MS = 700

function withDocumentos(expediente: Expediente): ExpedienteConDocumentos {
  return {
    expediente: { ...expediente },
    documentos: MOCK_DOCUMENTOS.filter((d) => d.expedienteId === expediente.id).map((d) => ({
      ...d,
      subidoPorNombre: resolveUserName(d.subidoPor),
    })),
  }
}

function delay<T>(produce: () => T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(produce()), LATENCY_MS))
}

export const mockDocumentoRepository: DocumentoRepository = {
  listGroupedByExpediente: () =>
    delay(() => MOCK_EXPEDIENTES.filter((e) => canSeeExpediente(e.id)).map(withDocumentos)),
  getByExpediente: (expedienteId) =>
    delay(() => {
      const expediente = MOCK_EXPEDIENTES.find((e) => e.id === expedienteId)
      return expediente && canSeeExpediente(expedienteId) ? withDocumentos(expediente) : null
    }),
  listRecientes: (limit) =>
    new Promise((resolve) =>
      setTimeout(
        () =>
          resolve(
            MOCK_DOCUMENTOS.filter((d) => canSeeExpediente(d.expedienteId))
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, limit)
              .map((d) => ({
                ...d,
                subidoPorNombre: resolveUserName(d.subidoPor),
                radicado: MOCK_EXPEDIENTES.find((e) => e.id === d.expedienteId)?.radicado ?? '',
              })),
          ),
        LATENCY_MS,
      ),
    ),
  // Keeps only the metadata, in memory; the file itself is not stored.
  upload: async (expedienteId, file, tipo, categoria, nombre, confirmarDuplicado) => {
    const sha256 = await sha256Hex(file)
    const existente = MOCK_DOCUMENTOS.find((d) => d.expedienteId === expedienteId && d.sha256 === sha256)
    if (existente && !confirmarDuplicado) {
      throw new ApiError(409, `Este archivo ya está en el expediente como «${existente.nombre}».`)
    }
    const radicado = MOCK_EXPEDIENTES.find((e) => e.id === expedienteId)?.radicado ?? 'SIN-RADICADO'
    const consecutivo = MOCK_DOCUMENTOS.filter((d) => d.expedienteId === expedienteId && d.tipo === tipo).length + 1
    const extension = file.type === 'image/jpeg' ? 'jpg' : (file.name.split('.').pop() ?? '').toLowerCase()
    MOCK_DOCUMENTOS.push({
      id: crypto.randomUUID(),
      expedienteId,
      nombre: `${radicado.replace(/[^A-Za-z0-9-]/g, '')}_${new Date().toISOString().slice(0, 10)}_${tipo}_${nombre.trim()}_${String(consecutivo).padStart(3, '0')}.${extension}`,
      tipo,
      categoria,
      mime: file.type,
      tamano: file.size,
      sha256,
      subidoPor: getMockUserId() ?? '',
      createdAt: new Date().toISOString(),
    })
  },
  remove: async (documentoId) => {
    const index = MOCK_DOCUMENTOS.findIndex((d) => d.id === documentoId)
    if (index >= 0) MOCK_DOCUMENTOS.splice(index, 1)
  },
  getDownloadUrl: async () => {
    throw new Error('La descarga no está disponible con datos de prueba.')
  },
  getPreviewUrl: async () => {
    throw new Error('La vista previa no está disponible con datos de prueba.')
  },
}

/** Loads the documents of each expediente and resolves uploader names in one batch. */
async function fetchGroups(expedientes: Expediente[]): Promise<ExpedienteConDocumentos[]> {
  const groups = await Promise.all(
    expedientes.map(async (expediente) => ({
      expediente,
      documentos: await httpExpedienteRepository.listDocumentos(expediente.id),
    })),
  )
  const ids = groups.flatMap((g) => g.documentos.map((d) => d.subidoPor))
  const names = new Map((await httpUsuarioRepository.resumen(ids)).map((u) => [u.id, u.nombre]))
  return groups.map(({ expediente, documentos }) => ({
    expediente,
    documentos: documentos.map((d) => ({
      ...d,
      subidoPorNombre: names.get(d.subidoPor) ?? 'Usuario desconocido',
    })),
  }))
}

export const httpDocumentoRepository: DocumentoRepository = {
  listGroupedByExpediente: async () => fetchGroups(await httpExpedienteRepository.list()),
  getByExpediente: async (expedienteId) => {
    const expediente = await httpExpedienteRepository.getById(expedienteId)
    return expediente ? (await fetchGroups([expediente]))[0] : null
  },
  listRecientes: async (limit) =>
    (await httpDocumentoRepository.listGroupedByExpediente())
      .flatMap((g) => g.documentos.map((d) => ({ ...d, radicado: g.expediente.radicado })))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit),
  upload: async (expedienteId, file, tipo, categoria, nombre, confirmarDuplicado = false) => {
    const form = new FormData()
    form.append('archivo', file)
    form.append('tipo', tipo)
    form.append('categoria', categoria)
    form.append('nombre', nombre.trim())
    form.append('confirmarDuplicado', String(confirmarDuplicado))
    await api(`/expedientes/${expedienteId}/documentos`, { method: 'POST', body: form })
  },
  remove: async (documentoId) => {
    await api(`/documentos/${encodeURIComponent(documentoId)}`, { method: 'DELETE' })
  },
  getDownloadUrl: async (documentoId) =>
    (await api<{ url: string }>(`/documentos/${documentoId}/descarga`)).url,
  getPreviewUrl: async (documentoId) =>
    (await api<{ url: string }>(`/documentos/${documentoId}/vista`)).url,
}

export const documentoRepository: DocumentoRepository = isBackendConfigured
  ? httpDocumentoRepository
  : mockDocumentoRepository
