import { getToken, normalizeUser, clearToken } from './session.js'

/* set VITE_API_URL only when the API lives on another origin;
   by default requests go to /api on the same origin (Vite proxies it in dev) */
const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

/* a request that never answers would leave buttons spinning forever,
   so every call is cut off after 15 seconds */
const TIMEOUT_MS = 15000

/* Development advice belongs on the developer's screen, never on a
   customer's. A real visitor gets a sentence they can act on instead of a
   command to run in a terminal. */
const DEV = import.meta.env.DEV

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

    /* The server answers with a plain sentence in "message". Only that text
       reaches the user. If a reply has no clear sentence, show a safe one. */
    if (!res.ok) {
      const serverText = typeof data.message === 'string' ? data.message : ''
      const looksTechnical = /server|backend|database|mongodb|smtp|endpoint|json|500|failed/i.test(serverText)
      if (serverText && res.status < 500) {
        throw new Error(looksTechnical ? 'Something went wrong. Check what you entered and try again.' : serverText)
      }
      throw new Error('Something went wrong on our side. Try again in a moment. If the problem stays, write to support and say what happened.')
    }

    /* /auth/me and /auth/login both return { user: {...} } */
    if (data.user) data.user = normalizeUser(data.user)

    return data
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('This is taking longer than usual. Check your connection and try again.')
    }

    /* fetch itself failed: nothing answered. The user only needs to know
       to check the connection; the reason stays in the developer console. */
    if (err instanceof TypeError) {
      if (DEV) console.warn('[api] connection failed:', err.message)
      throw new Error('We could not reach QuickHire. Check your connection and try again.')
    }

    throw err
  } finally {
    clearTimeout(timer)
  }
}
