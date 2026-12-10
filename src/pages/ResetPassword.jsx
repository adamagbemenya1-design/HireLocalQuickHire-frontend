import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import Brand from '../components/Brand.jsx'

/* The page the password-reset email links to. The token is in the address:
   /reset-password?token=...  It works once and expires in one hour. */

export default function ResetPassword() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') || ''

  const [form, setForm] = useState({ password: '', confirm: '' })
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  /* no token means "I forgot it": ask for the address and send the link */
  const [email, setEmail] = useState('')

  const missingToken = !token

  useEffect(() => {
    setError('')
  }, [token])

  async function requestLink(e) {
    e.preventDefault()
    setError('')
    setNote('')
    setBusy(true)
    try {
      const res = await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      })
      setNote(res.message || 'Check your inbox for the reset link.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setNote('')

    if (form.password.length < 6) {
      setError('Your password needs at least 6 characters')
      return
    }

    if (form.password !== form.confirm) {
      setError('The two passwords are not the same')
      return
    }

    setBusy(true)
    try {
      const res = await api('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password: form.password })
      })
      setNote(res.message || 'Password updated. Log in with your new password.')
      setForm({ password: '', confirm: '' })
      setTimeout(() => nav('/'), 2500)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen">
      <header className="glass-bar sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Brand size="md" />
          <Link to="/" className="neu-btn neu-btn-sm rounded-xl">
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-md px-5 py-12 sm:px-8">
        <div className="neu rounded-xl p-6 sm:p-7">
          <h1 className="text-xl font-semibold tracking-tight text-ink">
            {missingToken ? 'Reset your password' : 'Choose a new password'}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {missingToken
              ? 'Enter the email on your account and we send a link. The link works once and expires in one hour.'
              : 'Use at least 6 characters. You will log in with it from now on.'}
          </p>

          {missingToken ? (
            <form onSubmit={requestLink} className="mt-5 space-y-4">
              <div>
                <label htmlFor="reset-email" className="mb-2 block text-sm font-medium text-ink-soft">
                  Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  className="field rounded-xl"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              {error && (
                <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{error}</p>
              )}
              {note && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-brand">{note}</p>}

              <button type="submit" disabled={busy} className="neu-primary neu-primary-lg w-full rounded-xl">
                {busy ? 'Sending…' : 'Send reset link'}
              </button>
              {/* Only while there is no error. "Check the spam folder" beside
                  "email is not set up" would send someone to look for a mail
                  that was never sent. */}
              {!error && (
                <p className="text-center text-[11px] text-ink-faint">
                  Check the spam folder if it does not arrive in a minute.
                </p>
              )}
            </form>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="reset-password" className="mb-2 block text-sm font-medium text-ink-soft">
                  New password
                </label>
                <input
                  id="reset-password"
                  type="password"
                  className="field rounded-xl"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  required
                />
              </div>

              <div>
                <label htmlFor="reset-confirm" className="mb-2 block text-sm font-medium text-ink-soft">
                  Type it again
                </label>
                <input
                  id="reset-confirm"
                  type="password"
                  className="field rounded-xl"
                  value={form.confirm}
                  onChange={e => setForm({ ...form, confirm: e.target.value })}
                  placeholder="Same password"
                  autoComplete="new-password"
                  required
                />
              </div>

              {error && (
                <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{error}</p>
              )}
              {note && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-brand">{note}</p>}

              <button type="submit" disabled={busy} className="neu-primary neu-primary-lg w-full rounded-xl">
                {busy ? 'Saving…' : 'Save new password'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-ink-muted">
            <Link to="/" className="font-semibold text-brand hover:underline">
              Back to the board
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
