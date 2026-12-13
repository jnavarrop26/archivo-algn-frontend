import type { RolUsuario } from '../features/expedientes/model.ts'
import { can, type Permission } from '../features/usuarios/permissions.ts'

export type ViewId = 'inicio' | 'expedientes' | 'documentos' | 'usuarios' | 'registros' | 'perfil' | 'ajustes'

export const DEFAULT_VIEW: ViewId = 'inicio'

export const NAV_ITEMS: ReadonlyArray<{ id: ViewId; label: string }> = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'expedientes', label: 'Expedientes' },
  { id: 'documentos', label: 'Documentos' },
  { id: 'usuarios', label: 'Usuarios' },
  { id: 'registros', label: 'Registros' },
  { id: 'perfil', label: 'Perfil' },
  { id: 'ajustes', label: 'Ajustes' },
]

/** URL of each top-level view. */
export const VIEW_PATHS: Record<ViewId, string> = {
  inicio: '/',
  expedientes: '/expedientes',
  documentos: '/documentos',
  usuarios: '/usuarios',
  registros: '/registros',
  perfil: '/perfil',
  ajustes: '/ajustes',
}

/** Timeline page of one expediente. */
export const expedientePath = (id: string) => `${VIEW_PATHS.expedientes}/${encodeURIComponent(id)}`

/** Documents page of one expediente. */
export const documentosPath = (id: string) => `${VIEW_PATHS.documentos}/${encodeURIComponent(id)}`

/** The top-level view a URL belongs to (used to highlight the menu). Unknown paths map to inicio. */
export function viewFromPath(pathname: string): ViewId {
  const first = pathname.split('/')[1] ?? ''
  const match = NAV_ITEMS.find((item) => item.id !== 'inicio' && item.id === first)
  return match ? match.id : DEFAULT_VIEW
}

/** Permission required to open a view; views not listed are open to everyone. */
const VIEW_PERMISSION: Partial<Record<ViewId, Permission>> = {
  expedientes: 'expedientes.ver',
  documentos: 'documentos.ver',
  usuarios: 'usuarios.ver',
  registros: 'logs.ver',
}

export function canOpenView(rol: RolUsuario | undefined, view: ViewId): boolean {
  const required = VIEW_PERMISSION[view]
  return required === undefined || can(rol, required)
}
