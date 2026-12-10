import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { clearToken, getToken } from '../lib/session.js'

/* The admin console. Every call goes to /api/admin/*, which the backend
   guards with protect + adminOnly, so hiding this page is only a courtesy:
   the server refuses a non-admin no matter what the browser does. */

const TABS = [
  ['overview', 'Overview'],
  ['users', 'Users'],
  ['jobs', 'Jobs'],
  ['reports', 'Reports']
]

import Brand from '../components/Brand.jsx'

export default function Admin() {
  const nav = useNavigate()
  const [me, setMe] = useState(null)
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadStats() {
    const res = await api('/admin/stats')
    setStats(res.stats)
  }

  useEffect(() => {
    if (!getToken()) {
      nav('/admin/login', { replace: true })
      return
    }
    let cancelled = false
    api('/auth/me')
      .then(res => {
        if (cancelled) return
        if (res.user.role !== 'admin') {
          /* not an admin: send them to the console's own sign-in page rather
             than the public site, so they land somewhere that makes sense */
          nav('/admin/login', { replace: true })
          return
        }
        setMe(res.user)
        return loadStats()
      })
      .catch(() => nav('/admin/login', { replace: true }))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [nav])

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    clearToken()
    nav('/')
  }

  function flash(message) {
    setNote(message)
    setTimeout(() => setNote(''), 3000)
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="neu-sm h-8 w-44 animate-pulse rounded-xl" />
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="neu-sm h-24 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <header className="glass-bar sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:gap-3 sm:px-8">
          <div className="flex items-center gap-2">
            <Brand size="md" />
            <span className="neu-inset rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-brand max-[359px]:hidden">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] font-medium text-ink-muted sm:block">{me?.email}</span>
            <button onClick={logout} className="neu-btn neu-btn-sm rounded-xl">
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M8 4H5a1 1 0 00-1 1v10a1 1 0 001 1h3M13 14l4-4-4-4M17 10H8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
        <div className="neu-inset mb-6 flex flex-wrap gap-1.5 rounded-xl p-1.5">
          {TABS.map(([value, label]) => (
            <button
              key={value}
              onClick={() => {
                setTab(value)
                setError('')
              }}
              className={`rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${
                tab === value ? 'neu-sm text-brand' : 'text-ink-soft hover:text-ink'
              }`}
            >
              {label}
              {value === 'reports' && stats?.openReports > 0 && (
                <span className="ml-1.5 rounded-full bg-accent px-1.5 text-[10px] font-semibold text-ink">
                  {stats.openReports}
                </span>
              )}
            </button>
          ))}
        </div>

        {note && <p className="neu-inset mb-4 rounded-xl px-4 py-2.5 text-sm font-medium text-brand">{note}</p>}
        {error && <p className="neu-inset mb-4 rounded-xl px-4 py-2.5 text-sm font-medium text-danger">{error}</p>}

        {tab === 'overview' && <Overview stats={stats} onRefresh={loadStats} />}
        {tab === 'users' && <Users onError={setError} onFlash={flash} onRefresh={loadStats} />}
        {tab === 'jobs' && <Jobs onError={setError} onFlash={flash} />}
        {tab === 'reports' && <Reports onError={setError} onFlash={flash} onRefresh={loadStats} />}
      </main>
    </div>
  )
}

/* ---------------------------------------------------------------- overview */
function Overview({ stats, onRefresh }) {
  if (!stats) return <div className="neu-sm h-40 animate-pulse rounded-xl" />

  const cards = [
    ['Job seekers', stats.seekers, 'Worker accounts'],
    ['Employers', stats.employers, 'Business accounts'],
    ['Open jobs', stats.openJobs, `${stats.jobs} posted in total`],
    ['Open reports', stats.openReports, 'Waiting for a decision']
  ]
  const more = [
    ['Suspended accounts', stats.suspended],
    ['Employers to verify', stats.unverifiedEmployers],
    ['Jobs taken down', stats.removedJobs],
    ['Applications', stats.applications],
    ['Completed jobs', stats.completed],
    ['Admins', stats.admins]
  ]

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, value, hint]) => (
          <div key={label} className="neu rounded-xl p-4">
            <div className="text-2xl font-semibold tracking-tight text-ink">{value}</div>
            <div className="mt-1 text-[13px] font-semibold text-ink-soft">{label}</div>
            <div className="mt-0.5 text-[11px] text-ink-faint">{hint}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {more.map(([label, value]) => (
          <div key={label} className="neu-sm flex items-center justify-between rounded-xl px-4 py-3">
            <span className="text-[13px] font-medium text-ink-soft">{label}</span>
            <span className="text-sm font-semibold text-ink">{value}</span>
          </div>
        ))}
      </div>

      <button onClick={onRefresh} className="neu-btn mt-4 rounded-xl">
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 10a6 6 0 0110.5-4L16 7.5M16 4v3.5h-3.5M16 10a6 6 0 01-10.5 4L4 12.5M4 16v-3.5h3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Refresh numbers
      </button>
    </>
  )
}

/* ------------------------------------------------------------------- users */
function Users({ onError, onFlash, onRefresh }) {
  const [users, setUsers] = useState(null)
  const [total, setTotal] = useState(0)
  const [role, setRole] = useState('')
  const [q, setQ] = useState('')
  const [applied, setApplied] = useState({ role: '', q: '' })
  const [busy, setBusy] = useState(null)

  useEffect(() => {
    let cancelled = false
    setUsers(null)
    const params = new URLSearchParams()
    if (applied.role) params.set('role', applied.role)
    if (applied.q.trim()) params.set('q', applied.q.trim())
    api(`/admin/users${params.toString() ? `?${params}` : ''}`)
      .then(res => {
        if (cancelled) return
        setUsers(res.users)
        setTotal(res.total)
      })
      .catch(err => {
        if (!cancelled) {
          onError(err.message)
          setUsers([])
        }
      })
    return () => {
      cancelled = true
    }
  }, [applied, onError])

  async function act(user, patch, successMessage) {
    setBusy(user.id)
    onError('')
    try {
      await api(`/admin/users/${user.id}`, { method: 'PATCH', body: JSON.stringify(patch) })
      setUsers(list => list.map(u => (u.id === user.id ? { ...u, ...patch } : u)))
      onFlash(successMessage)
      onRefresh().catch(() => {})
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(null)
    }
  }

  async function remove(user) {
    if (!window.confirm(`Delete ${user.name}? Their jobs, applications and reviews go with them.`)) return
    setBusy(user.id)
    onError('')
    try {
      await api(`/admin/users/${user.id}`, { method: 'DELETE' })
      setUsers(list => list.filter(u => u.id !== user.id))
      setTotal(t => Math.max(0, t - 1))
      onFlash('Account removed.')
      onRefresh().catch(() => {})
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <form
        onSubmit={e => {
          e.preventDefault()
          setApplied({ role, q })
        }}
        className="mb-4 grid gap-2 sm:grid-cols-[160px_1fr_auto]"
      >
        <select
          id="admin-user-role"
          aria-label="Role"
          className="field rounded-xl"
          value={role}
          onChange={e => setRole(e.target.value)}
        >
          <option value="">All roles</option>
          <option value="jobseeker">Job seekers</option>
          <option value="employer">Employers</option>
          <option value="admin">Admins</option>
        </select>
        <input
          id="admin-user-search"
          aria-label="Search by name, email or area"
          className="field rounded-xl"
          placeholder="Search by name, email or area"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        <button type="submit" className="neu-primary rounded-xl">
          <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2L17 17" strokeLinecap="round" /></svg>
          Search
        </button>
      </form>

      {users === null ? (
        <div className="neu-sm h-48 animate-pulse rounded-xl" />
      ) : users.length === 0 ? (
        <div className="neu-inset rounded-xl p-6 text-center text-[13px] text-ink-muted">No accounts match.</div>
      ) : (
        <>
          <p className="mb-2 px-1 text-[11px] font-semibold text-ink-faint">{total} account(s)</p>
          <ul className="space-y-2.5">
            {users.map(user => (
              <li key={user.id} className="neu-sm rounded-xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-[14px] font-semibold text-ink">{user.name}</span>
                      <span className="neu-inset rounded-full px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                        {user.role}
                      </span>
                      {user.verified && (
                        <span className="rounded-full bg-tone-brand px-2 py-0.5 text-[10px] font-semibold text-brand">
                          Verified
                        </span>
                      )}
                      {user.suspended && (
                        <span className="rounded-full bg-tone-warn px-2 py-0.5 text-[10px] font-semibold text-warn">
                          Suspended
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-ink-muted">
                      {user.email}
                      {user.phone ? ` · ${user.phone}` : ''}
                      {user.area ? ` · ${user.area}` : ''}
                    </div>
                    {user.skills?.length > 0 && (
                      <div className="mt-1 truncate text-[11px] text-ink-faint">{user.skills.join(', ')}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {user.role === 'employer' && (
                      <button
                        onClick={() =>
                          act(user, { verified: !user.verified }, user.verified ? 'Badge removed.' : 'Employer verified.')
                        }
                        disabled={busy === user.id}
                        className="neu-btn neu-btn-xs rounded-lg"
                      >
                        {user.verified ? 'Unverify' : 'Verify'}
                      </button>
                    )}
                    <button
                      onClick={() =>
                        act(user, { suspended: !user.suspended }, user.suspended ? 'Account restored.' : 'Account suspended.')
                      }
                      disabled={busy === user.id}
                      className="neu-btn neu-btn-xs rounded-lg"
                    >
                      {user.suspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                    {user.role !== 'admin' && (
                      <button
                        onClick={() => remove(user)}
                        disabled={busy === user.id}
                        className="neu-btn neu-btn-xs rounded-lg text-danger"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/* -------------------------------------------------------------------- jobs */
function Jobs({ onError, onFlash }) {
  const [jobs, setJobs] = useState(null)
  const [q, setQ] = useState('')
  const [applied, setApplied] = useState('')
  const [busy, setBusy] = useState(null)

  useEffect(() => {
    let cancelled = false
    setJobs(null)
    const params = new URLSearchParams()
    if (applied.trim()) params.set('q', applied.trim())
    api(`/admin/jobs${params.toString() ? `?${params}` : ''}`)
      .then(res => {
        if (!cancelled) setJobs(res.jobs)
      })
      .catch(err => {
        if (!cancelled) {
          onError(err.message)
          setJobs([])
        }
      })
    return () => {
      cancelled = true
    }
  }, [applied, onError])

  async function moderate(job, moderation) {
    let note = ''
    if (moderation === 'removed') {
      note = window.prompt('Why is this job being taken down? (shown to the employer)', '') || ''
    }
    setBusy(job.id)
    onError('')
    try {
      await api(`/admin/jobs/${job.id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ moderation, note })
      })
      setJobs(list =>
        list.map(j => (j.id === job.id ? { ...j, moderation, moderation_note: note } : j))
      )
      onFlash(moderation === 'removed' ? 'Job taken down.' : 'Job restored to the board.')
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <form
        onSubmit={e => {
          e.preventDefault()
          setApplied(q)
        }}
        className="mb-4 flex gap-2"
      >
        <input
          id="admin-job-search"
          aria-label="Search by title, area or category"
          className="field flex-1 rounded-xl"
          placeholder="Search by title, area or category"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        <button type="submit" className="neu-primary rounded-xl">
          <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2L17 17" strokeLinecap="round" /></svg>
          Search
        </button>
      </form>

      {jobs === null ? (
        <div className="neu-sm h-48 animate-pulse rounded-xl" />
      ) : jobs.length === 0 ? (
        <div className="neu-inset rounded-xl p-6 text-center text-[13px] text-ink-muted">No jobs match.</div>
      ) : (
        <ul className="space-y-2.5">
          {jobs.map(job => (
            <li key={job.id} className="neu-sm rounded-xl p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-[14px] font-semibold text-ink">{job.title}</span>
                    <span className="neu-inset rounded-full px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                      {job.status}
                    </span>
                    {job.moderation === 'removed' && (
                      <span className="rounded-full bg-tone-warn px-2 py-0.5 text-[10px] font-semibold text-warn">
                        Removed
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-ink-muted">
                    {job.employer_name}
                    {job.employer_verified ? ' ✓' : ''} · {job.location || 'No area'} · {job.category}
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-faint">
                    {job.applicant_count} applicant{job.applicant_count === 1 ? '' : 's'} ·{' '}
                    {new Date(job.created_at).toLocaleDateString()}
                  </div>
                  {job.moderation_note && (
                    <div className="mt-1 text-[11px] text-warn">Note: {job.moderation_note}</div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Link to={`/jobs/${job.id}`} className="neu-btn neu-btn-xs rounded-lg">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><circle cx="10" cy="10" r="2.5" /></svg>
                    View
                  </Link>
                  {job.moderation === 'removed' ? (
                    <button
                      onClick={() => moderate(job, 'live')}
                      disabled={busy === job.id}
                      className="neu-primary neu-btn-xs rounded-lg"
                    >
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 10a6 6 0 0110.5-4L16 7.5M16 4v3.5h-3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      Restore
                    </button>
                  ) : (
                    <button
                      onClick={() => moderate(job, 'removed')}
                      disabled={busy === job.id}
                      className="neu-btn neu-btn-xs rounded-lg text-danger"
                    >
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" /></svg>
                      Take down
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/* ----------------------------------------------------------------- reports */
function Reports({ onError, onFlash, onRefresh }) {
  const [reports, setReports] = useState(null)
  const [status, setStatus] = useState('open')
  const [busy, setBusy] = useState(null)
  /* A note per report, typed inline. This used to be window.prompt(), which
     blocks the page, cannot be styled, is suppressed by some browsers after
     a few uses, and returns null when dismissed — so a click on Resolve
     could silently do nothing. */
  const [notes, setNotes] = useState({})

  useEffect(() => {
    let cancelled = false
    setReports(null)
    api(`/admin/reports?status=${status}`)
      .then(res => {
        if (!cancelled) setReports(res.reports)
      })
      .catch(err => {
        if (!cancelled) {
          onError(err.message)
          setReports([])
        }
      })
    return () => {
      cancelled = true
    }
  }, [status, onError])

  async function decide(report, next) {
    setBusy(report.id)
    onError('')
    try {
      await api(`/admin/reports/${report.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next, note: (notes[report.id] || '').trim() })
      })
      setReports(list => list.filter(r => r.id !== report.id))
      onFlash(next === 'resolved' ? 'Report resolved.' : 'Report dismissed.')
      onRefresh().catch(() => {})
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div className="neu-inset mb-4 inline-flex rounded-xl p-1.5">
        {['open', 'resolved', 'dismissed'].map(value => (
          <button
            key={value}
            onClick={() => setStatus(value)}
            className={`rounded-xl px-3 py-1.5 text-[12px] font-semibold capitalize transition-colors duration-200 ${
              status === value ? 'neu-sm text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {reports === null ? (
        <div className="neu-sm h-48 animate-pulse rounded-xl" />
      ) : reports.length === 0 ? (
        <div className="neu-inset rounded-xl p-6 text-center text-[13px] text-ink-muted">
          Nothing {status} — the queue is clear.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {reports.map(report => (
            <li key={report.id} className="neu-sm rounded-xl p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-semibold text-ink">{report.reason}</span>
                    <span className="neu-inset rounded-full px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                      {report.target_type}
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] text-ink-soft">
                    <span className="font-semibold">About:</span>{' '}
                    {report.target ? (
                      <>
                        {report.target.label}
                        {report.target.extra ? ` — ${report.target.extra}` : ''}
                      </>
                    ) : (
                      'deleted or missing'
                    )}
                  </div>
                  {report.details && (
                    <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{report.details}</p>
                  )}
                  <div className="mt-1 text-[11px] text-ink-faint">
                    by {report.reporter_name} · {new Date(report.created_at).toLocaleString()}
                  </div>
                  {report.resolution_note && (
                    <div className="mt-1 text-[11px] text-ink-muted">Note: {report.resolution_note}</div>
                  )}

                  {report.status === 'open' && (
                    <input
                      className="field mt-2 max-w-sm rounded-lg text-[12px]"
                      placeholder="Note for the record (optional)"
                      value={notes[report.id] || ''}
                      onChange={e => setNotes({ ...notes, [report.id]: e.target.value })}
                      aria-label="Resolution note"
                    />
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {report.target?.kind === 'job' && (
                    <Link to={`/jobs/${report.target_id}`} className="neu-btn neu-btn-xs rounded-lg">
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><circle cx="10" cy="10" r="2.5" /></svg>
                      Open job
                    </Link>
                  )}
                  {report.status === 'open' && (
                    <>
                      <button
                        onClick={() => decide(report, 'resolved')}
                        disabled={busy === report.id}
                        className="neu-primary neu-btn-xs rounded-lg"
                      >
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        Resolve
                      </button>
                      <button
                        onClick={() => decide(report, 'dismissed')}
                        disabled={busy === report.id}
                        className="neu-btn neu-btn-xs rounded-lg"
                      >
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" /></svg>
                        Dismiss
                      </button>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
