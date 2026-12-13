import { can } from '../usuarios/permissions.ts'
import { getMockUser } from '../usuarios/mockSession.ts'
import { MOCK_ASIGNACIONES } from './mockData.ts'

/** Mock-side access rule: ids the current user may see, or `null` for all. */
export function visibleExpedienteIds(): Set<string> | null {
  const user = getMockUser()
  if (!user) return new Set()
  if (can(user.rol, 'expedientes.verTodos')) return null
  return new Set(
    Object.entries(MOCK_ASIGNACIONES)
      .filter(([, users]) => users.includes(user.id))
      .map(([id]) => id),
  )
}

export function canSeeExpediente(id: string): boolean {
  const visible = visibleExpedienteIds()
  return visible === null || visible.has(id)
}
