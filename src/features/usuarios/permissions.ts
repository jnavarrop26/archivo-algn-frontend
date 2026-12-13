import type { RolUsuario } from '../expedientes/model.ts'
import { useCurrentUser } from './CurrentUserContext.tsx'

export type Permission =
  | 'expedientes.ver'
  /** See every expediente instead of only the assigned ones. */
  | 'expedientes.verTodos'
  | 'expedientes.crear'
  /** Choose which users can see an expediente. */
  | 'expedientes.asignar'
  | 'eventos.crear'
  | 'eventos.editar'
  | 'eventos.eliminar'
  | 'documentos.ver'
  | 'documentos.subir'
  | 'documentos.eliminar'
  | 'usuarios.ver'
  | 'usuarios.crear'
  | 'logs.ver'

/** Single source of truth for what each role may do. */
const MATRIX: Record<RolUsuario, ReadonlySet<Permission>> = {
  ADMIN: new Set<Permission>([
    'expedientes.ver',
    'expedientes.verTodos',
    'expedientes.crear',
    'expedientes.asignar',
    'eventos.crear',
    'eventos.editar',
    'eventos.eliminar',
    'documentos.ver',
    'documentos.subir',
    'documentos.eliminar',
    'usuarios.ver',
    'usuarios.crear',
    'logs.ver',
  ]),
  ABOGADO: new Set<Permission>([
    'expedientes.ver',
    'expedientes.crear',
    'eventos.crear',
    'eventos.editar',
    'eventos.eliminar',
    'documentos.ver',
    'documentos.subir',
    'documentos.eliminar',
  ]),
  ASISTENTE: new Set<Permission>([
    'expedientes.ver',
    'eventos.crear',
    'eventos.editar',
    'documentos.ver',
    'documentos.subir',
  ]),
}

export function can(rol: RolUsuario | undefined, permission: Permission): boolean {
  return rol !== undefined && MATRIX[rol].has(permission)
}

/** Permission checks bound to the signed-in user (all false until loaded). */
export function usePermissions() {
  const { state } = useCurrentUser()
  const rol = state.status === 'ready' ? state.user.rol : undefined
  return { rol, can: (permission: Permission) => can(rol, permission) }
}
