import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/**
 * Older versions kept the session (access and refresh tokens) and the simulated role in
 * localStorage, which survives closing the browser. Remove those leftovers once.
 */
function purgeLegacyStorage() {
  try {
    for (const name of Object.keys(localStorage)) {
      if (name.startsWith('sb-') && name.endsWith('-auth-token')) localStorage.removeItem(name)
    }
    localStorage.removeItem('archivo-algn.mockUser')
  } catch {
    /* Storage can be unavailable (private mode); nothing to clean then. */
  }
}

/**
 * `null` when the environment is not configured; the app then runs on mock data.
 * The session lives in sessionStorage: it survives a reload but disappears when the tab is
 * closed, so tokens are not left on disk between days.
 */
export const supabase =
  url && key
    ? (purgeLegacyStorage(), createClient(url, key, { auth: { storage: window.sessionStorage } }))
    : null

export const isBackendConfigured = supabase !== null
