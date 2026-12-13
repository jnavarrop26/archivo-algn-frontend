import { supabase } from './supabase.ts'

/** Non-2xx response from the backend. `message` is the user-facing text of the `{ message }` body. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

/** Calls `/api{path}` with the Supabase access token (refreshed by supabase-js). */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options)
  if (response.status === 401 && supabase) {
    // The token may have been revoked or expired between refreshes: renew it once and retry.
    const { data, error } = await supabase.auth.refreshSession()
    if (!error && data.session) {
      response = await send(path, options)
    }
    if (response.status === 401) {
      // The session is really gone: signing out lets the app return to the login.
      await supabase.auth.signOut({ scope: 'local' })
    }
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null
    throw new ApiError(response.status, payload?.message ?? 'No se pudo completar la solicitud.')
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

async function send(path: string, { method = 'GET', body }: RequestOptions): Promise<Response> {
  const session = (await supabase?.auth.getSession())?.data.session
  const headers = new Headers()
  if (session) headers.set('Authorization', `Bearer ${session.access_token}`)
  // For FormData the browser sets the multipart Content-Type (with its boundary) itself.
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers.set('Content-Type', 'application/json')

  return fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  })
}
