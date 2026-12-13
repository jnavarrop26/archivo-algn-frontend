import type { UsuarioResponse } from './model.ts'

export const USER_IDS = {
  laura: '7a1f0c2e-3b4d-4e5f-8a6b-1c2d3e4f5a01',
  pedro: '7a1f0c2e-3b4d-4e5f-8a6b-1c2d3e4f5a02',
  ana: '7a1f0c2e-3b4d-4e5f-8a6b-1c2d3e4f5a03',
  diego: '7a1f0c2e-3b4d-4e5f-8a6b-1c2d3e4f5a04',
} as const

export const MOCK_USUARIOS: UsuarioResponse[] = [
  { id: USER_IDS.laura, nombre: 'Laura Gómez', email: 'laura.gomez@archivo-algn.example', rol: 'ABOGADO', activo: true, createdAt: '2025-02-10T14:30:00.000Z' },
  { id: USER_IDS.pedro, nombre: 'Pedro Salazar', email: 'pedro.salazar@archivo-algn.example', rol: 'ASISTENTE', activo: true, createdAt: '2025-05-22T09:15:00.000Z' },
  { id: USER_IDS.ana, nombre: 'Ana Beltrán', email: 'ana.beltran@archivo-algn.example', rol: 'ADMIN', activo: true, createdAt: '2024-11-03T16:00:00.000Z' },
  { id: USER_IDS.diego, nombre: 'Diego Herrera', email: 'diego.herrera@archivo-algn.example', rol: 'ABOGADO', activo: false, createdAt: '2024-07-15T11:40:00.000Z' },
]

/** Resolve a user UUID to a display name. */
export function resolveUserName(userId: string): string {
  return MOCK_USUARIOS.find((u) => u.id === userId)?.nombre ?? 'Usuario desconocido'
}

