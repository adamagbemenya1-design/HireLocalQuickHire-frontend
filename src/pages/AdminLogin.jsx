import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { setToken, getToken } from '../lib/session.js'

/* The admin console has its own door. It uses the same /auth/login endpoint
   as everyone else, but it refuses to move on unless the account that comes
   back is actually an admin — a seeker who lands here is told plainly rather
   than being sent into a redirect loop. The real check is still server-side:
   every /api/admin route runs protect + adminOnly. */

import Brand from '../components/Brand.jsx'

export default function AdminLogin() {
  const nav = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(true)
  const [loading, setLoading] = useState(false)

  /* Someone already signed in as an admin has nothing to do here. Any other
     signed-in account is left alone: replacing their session silently would
     be a surprise, so they see the form instead. */
  useEffect(() => {
    if (!getToken()) {
      setChecking(false)
      return
    }
    let cancelled = false
    api('/auth/me')
      .then(res => {
        if (cancelled) return
        if (res.user.role === 'admin') nav('/admin', { replace: true })
      })
      .catch(() => {
        /* not signed in: the form is exactly what they need */
      })
      .finally(() => {
        if (!cancelled) setChecking(false)
      })
    return () => {
      cancelled = true
    }
  }, [nav])

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, password: form.password })
      })

      /* A valid account that is not an admin must not enter the console. It
         stays signed in as itself — logging a real employer out because they
         opened the wrong page would be a surprise — and the message says why
         without revealing whether the email or the password was the wrong
         part (the API answers the same way for both). */
      if (res.user.role !== 'admin') {
        setToken(res.token)
        setError(
          'That account does not have admin access. You are signed in — use the main site to carry on.'
        )
        return
      }

      setToken(res.token)
      /* replace: the login page should not sit in the back button */
      nav('/admin', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="neu-sm h-72 w-full max-w-sm animate-pulse rounded-xl" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="px-6 py-5">
        <Brand size="md" />
      </header>

      <main className="flex flex-1 items-center justify-center px-6 pb-16 pt-4">
        <div className="neu rise w-full max-w-sm rounded-xl p-6 sm:p-7">
          <div className="neu-inset flex h-11 w-11 items-center justify-center rounded-xl text-ink-soft">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 3l7 3v5c0 4.2-2.9 7.7-7 9-4.1-1.3-7-4.8-7-9V6l7-3z" strokeLinejoin="round" />
              <path d="M9.5 12l1.8 1.8 3.4-3.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <h1 className="mt-4 text-[19px] font-semibold tracking-tight text-ink">Admin sign in</h1>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
            For QuickHire moderators. Accounts are created by the team, not through public sign-up.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-3.5">
            <div>
              <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-ink-soft">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                className="field rounded-xl"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                autoComplete="email"
                autoFocus
                required
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-ink-soft">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                className="field rounded-xl"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="Your password"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger" role="alert">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="neu-primary neu-primary-lg w-full rounded-xl">
              {loading ? 'Checking…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 border-t border-hairline pt-4 text-center text-[11px] leading-relaxed text-ink-faint">
            Looking for work or hiring?{' '}
            <Link to="/" className="font-semibold text-ink-soft hover:text-brand">
              Use the main site
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
