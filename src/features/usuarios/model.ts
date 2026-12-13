import type { RolUsuario, Usuario } from '../expedientes/model.ts'

/** Mirrors the backend `UsuarioResponse`. */
export interface UsuarioResponse extends Usuario {
  activo: boolean
  /** ISO-8601 instant. */
  createdAt: string
  /** Editable parts of `nombre`; missing in accounts that were never edited. */
  nombres?: string
  apellidos?: string | null
  telefono?: string | null
  tarjetaProfesional?: string | null
}

/** Body of `POST /api/usuarios` (ADMIN only). */
export interface NuevoUsuarioInput {
  nombres: string
  apellidos: string
  email: string
  rol: RolUsuario
  /** Initial password the administrator hands to the new user. */
  password: string
}

/** Body of `PUT /api/usuarios/me`. An empty optional field is cleared. */
export interface PerfilInput {
  nombres: string
  apellidos: string
  telefono: string
  tarjetaProfesional: string
}

export interface UsuarioResumen {
  id: string
  nombre: string
}

/** Display labels for the backend `Rol` codes. */
export const ROL_LABELS: Record<RolUsuario, string> = {
  ADMIN: 'Administrador',
  ABOGADO: 'Abogado',
  ASISTENTE: 'Asistente',
}

export function rolLabel(rol: string): string {
  return ROL_LABELS[rol as RolUsuario] ?? rol
}
