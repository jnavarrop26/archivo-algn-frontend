import type { RolUsuario } from '../expedientes/model.ts'
import { MOCK_USUARIOS, USER_IDS } from './mockData.ts'

const STORAGE_KEY = 'archivo-algn.mockUser'

/** One mock user per role, used by the development role switcher. */
export const MOCK_ROLE_USERS: Record<RolUsuario, string> = {
  ADMIN: USER_IDS.ana,
  ABOGADO: USER_IDS.laura,
  ASISTENTE: USER_IDS.pedro,
}

const DEFAULT_USER_ID = USER_IDS.laura

function readStoredUserId(): string | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    if (stored && MOCK_USUARIOS.some((u) => u.id === stored)) return stored
  } catch {
    /* Persistence is optional. */
  }
  return null
}

/** Mock "session": the signed-in user id, persisted by login or the dev role switcher. */
export function getMockUserId(): string {
  return readStoredUserId() ?? DEFAULT_USER_ID
}

/** Whether someone is signed in (a persisted session exists). */
export function hasMockSession(): boolean {
  return readStoredUserId() !== null
}

export function clearMockSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* Persistence is optional. */
  }
}

export function setMockUserId(id: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, id)
  } catch {
    /* Persistence is optional. */
  }
}

export function getMockUser() {
  const id = getMockUserId()
  return MOCK_USUARIOS.find((u) => u.id === id)
}
