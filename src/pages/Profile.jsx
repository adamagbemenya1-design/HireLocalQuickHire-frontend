import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { isSeeker } from '../lib/roles'
import { clearToken, getToken } from '../lib/session.js'

/* The account's own page. A job seeker edits the profile employers read
   when they browse available workers; an employer can update its number
   and its photo. */

const AVAILABILITY = ['Weekdays', 'Weekends', 'Evenings', 'Mornings', 'Full-time', 'Part-time']

import Brand from '../components/Brand.jsx'

export default function Profile() {
  const nav = useNavigate()
  const fileInput = useRef(null)

  const [user, setUser] = useState(null)
  const [form, setForm] = useState({ name: '', phone: '', area: '', skills: '', bio: '' })
  const [availability, setAvailability] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [claim, setClaim] = useState({ email: '', password: '' })
  const [claiming, setClaiming] = useState(false)

  useEffect(() => {
    if (!getToken()) {
      nav('/')
      return
    }
    let cancelled = false
    api('/auth/me')
      .then(res => {
        if (cancelled) return
        const me = res.user
        setUser(me)
        setForm({
          name: me.name || '',
          phone: me.phone || '',
          area: me.area || '',
          skills: (me.skills || []).join(', '),
          bio: me.bio || ''
        })
        setAvailability(me.availability || [])
      })
      .catch(() => nav('/'))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [nav])

  function toggleAvailability(slot) {
    setAvailability(list => (list.includes(slot) ? list.filter(x => x !== slot) : [...list, slot]))
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    setNote('')
    setSaving(true)
    try {
      /* the API takes skills as a list; the box is comma-separated */
      const skills = form.skills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 12)

      const res = await api('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          area: form.area,
          skills,
          availability,
          bio: form.bio
        })
      })
      setUser(res.user)
      setNote('Profile saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function uploadAvatar(e) {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    setError('')
    setNote('')
    setUploading(true)
    try {
      /* FormData, not JSON: the photo itself goes in the body */
      const body = new FormData()
      body.append('image', file)
      const res = await api('/uploads/avatar', { method: 'POST', body })
      setUser(res.user)
      setNote('Photo updated.')
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      /* clear the input so choosing the same file again still fires */
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  async function claimAccount(e) {
    e.preventDefault()
    setError('')
    setNote('')
    setClaiming(true)
    try {
      const res = await api('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ email: claim.email, password: claim.password })
      })
      setUser(res.user)
      setNote('Account claimed. You can now log in with your email and password.')
    } catch (err) {
      setError(err.message)
    } finally {
      setClaiming(false)
    }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    clearToken()
    nav('/')
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="neu-sm h-8 w-40 animate-pulse rounded-xl" />
        <div className="neu-sm mt-6 h-96 animate-pulse rounded-xl" />
      </div>
    )
  }

  const seeker = isSeeker(user)
  const otherPage = seeker ? '/find-work' : '/dashboard'

  return (
    <div className="min-h-screen">
      <header className="glass-bar sticky top-0 z-20">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Brand size="md" />
          <div className="flex items-center gap-2">
            <Link to={otherPage} className="neu-btn neu-btn-sm rounded-xl">
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 9.5L10 3l7 6.5V17a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" strokeLinejoin="round" /><path d="M8 18v-5h4v5" strokeLinejoin="round" /></svg>
              {seeker ? 'Find work' : 'Dashboard'}
            </Link>
            <button onClick={logout} className="neu-btn neu-btn-sm rounded-xl">
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M8 4H5a1 1 0 00-1 1v10a1 1 0 001 1h3M13 14l4-4-4-4M17 10H8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">Your profile</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {seeker
            ? 'This is what a business sees when they search for a worker. Your phone number is never shown publicly.'
            : 'How your business appears to job seekers.'}
        </p>

        <section className="neu mt-6 rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.name}
                className="neu-photo h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="neu-inset flex h-16 w-16 items-center justify-center rounded-full text-lg font-semibold text-ink-soft"
              >
                {(user?.name || '?')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map(w => w[0].toUpperCase())
                  .join('')}
              </span>
            )}
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-ink">Profile photo</div>
              <p className="text-[11px] text-ink-muted">JPG, PNG or WebP · up to 2 MB</p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={uploading}
                  className="neu-btn neu-btn-sm rounded-xl"
                >
                  <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 14l4-4 3 3 4-5 3 3" strokeLinecap="round" strokeLinejoin="round" /><rect x="2" y="3" width="16" height="14" rx="2" /></svg>
                  {uploading ? 'Uploading…' : 'Choose photo'}
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={uploadAvatar}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </section>

        <form onSubmit={save} className="neu mt-4 space-y-4 rounded-xl p-5 sm:p-6">
          <div>
            <label htmlFor="profile-name" className="mb-2 block text-sm font-medium text-ink-soft">
              {seeker ? 'Full name' : 'Business name'}
            </label>
            <input
              id="profile-name"
              className="field rounded-xl"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-phone" className="mb-2 block text-sm font-medium text-ink-soft">
                Phone number
              </label>
              <input
                id="profile-phone"
                className="field rounded-xl"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                inputMode="tel"
                placeholder="e.g. 024 111 2233"
              />
            </div>
            <div>
              <label htmlFor="profile-area" className="mb-2 block text-sm font-medium text-ink-soft">
                Area
              </label>
              <input
                id="profile-area"
                className="field rounded-xl"
                value={form.area}
                onChange={e => setForm({ ...form, area: e.target.value })}
                placeholder="e.g. Nima, Accra"
              />
            </div>
          </div>

          {seeker && (
            <>
              <div>
                <label htmlFor="profile-skills" className="mb-2 block text-sm font-medium text-ink-soft">
                  Skills
                </label>
                <input
                  id="profile-skills"
                  className="field rounded-xl"
                  value={form.skills}
                  onChange={e => setForm({ ...form, skills: e.target.value })}
                  placeholder="Separate with commas, e.g. Carpenter, Plumbing, Waiter"
                />
                <p className="mt-2 text-[11px] text-ink-muted">
                  Businesses search these words, so use the ones people would type.
                </p>
              </div>

              <div>
                <div className="mb-2 block text-sm font-medium text-ink-soft">When can you work?</div>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABILITY.map(slot => {
                    const on = availability.includes(slot)
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleAvailability(slot)}
                        aria-pressed={on}
                        className={
                          on
                            ? 'neu-inset-deep neu-btn-xs rounded-lg font-semibold text-brand'
                            : 'neu-btn neu-btn-xs rounded-lg'
                        }
                      >
                        {slot}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="profile-bio" className="mb-2 block text-sm font-medium text-ink-soft">
                  About you <span className="font-normal text-ink-faint">optional</span>
                </label>
                <textarea
                  id="profile-bio"
                  className="field rounded-xl"
                  rows="4"
                  maxLength="500"
                  value={form.bio}
                  onChange={e => setForm({ ...form, bio: e.target.value })}
                  placeholder="e.g. Three years waiting tables in Osu. I can start immediately and work weekends."
                />
                <p className="mt-1 text-[11px] text-ink-faint">{form.bio.length}/500</p>
              </div>
            </>
          )}

          {error && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{error}</p>}
          {note && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-brand">{note}</p>}

          <button type="submit" disabled={saving} className="neu-primary rounded-xl">
            <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </form>

        {user?.is_guest && (
          <section className="neu mt-4 rounded-xl p-5 sm:p-6">
            <h2 className="text-[15px] font-semibold text-ink">Keep this account</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
              Set an email and a password so you can log in from any device.
            </p>
            <form onSubmit={claimAccount} className="mt-4 space-y-3">
              <input
                className="field rounded-xl"
                type="email"
                placeholder="you@example.com"
                value={claim.email}
                onChange={e => setClaim({ ...claim, email: e.target.value })}
                required
              />
              <input
                className="field rounded-xl"
                type="password"
                placeholder="At least 6 characters"
                value={claim.password}
                onChange={e => setClaim({ ...claim, password: e.target.value })}
                required
              />
              <button type="submit" disabled={claiming} className="neu-primary rounded-xl">
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {claiming ? 'Saving…' : 'Claim account'}
              </button>
            </form>
          </section>
        )}

        {seeker && (
          <p className="mt-4 px-1 text-xs leading-relaxed text-ink-faint">
            Want to be found? Your area, a skill and a photo help businesses pick you on the{' '}
            <Link to="/workers" className="font-semibold text-brand hover:underline">
              find a worker
            </Link>{' '}
            page.
          </p>
        )}
      </main>
    </div>
  )
}
