import { getToken, normalizeUser, clearToken } from './session.js'

/* set VITE_API_URL only when the API lives on another origin;
   by default requests go to /api on the same origin (Vite proxies it in dev) */
const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

/* a request that never answers would leave buttons spinning forever,
   so every call is cut off after 15 seconds */
const TIMEOUT_MS = 15000

export async function api(path, opts = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  /* the token is read on every call, so logging in or out takes effect at once */
  const token = getToken()

  /* A photo upload sends a FormData body. The browser has to set
     Content-Type itself there, because only it knows the multipart
     boundary string; setting it by hand breaks the upload. */
  const isFormData = typeof FormData !== 'undefined' && opts.body instanceof FormData

  try {
    const res = await fetch(base + '/api' + path, {
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {})
      },
      ...opts,
      signal: controller.signal
    })
    const data = await res.json().catch(() => ({}))

    /* A 401 means the token is missing, expired or belongs to a deleted
       account. Dropping it here stops every later request from carrying a
       dead token and bouncing the person back to the login box. */
    if (res.status === 401) clearToken()

    /* the Express API answers with "message"; "error" is the fallback key */
    if (!res.ok) throw new Error(data.error || data.message || 'Request failed')

    /* /auth/me and /auth/login both return { user: {...} } */
    if (data.user) data.user = normalizeUser(data.user)

    return data
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('The server is taking too long to answer. Check that the backend is running, then try again.')
    }

    /* fetch itself failed: the backend is not listening on port 5000 */
    if (err instanceof TypeError) {
      throw new Error('Cannot reach the backend. Start it with: cd backend && npm run dev')
    }

    throw err
  } finally {
    clearTimeout(timer)
  }
}
