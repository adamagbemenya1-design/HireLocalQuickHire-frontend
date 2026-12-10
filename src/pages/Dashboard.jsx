import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../lib/api'
import { isSeeker } from '../lib/roles'
import { clearToken, getToken } from '../lib/session.js'
import { STATUS_LABELS, STATUS_TEXT, DOT, EMPLOYER_SETTABLE } from '../lib/stages.js'
import Brand from '../components/Brand.jsx'

/* The employer's desk: post roles, read applicants, and take one person all
   the way from "new" to a completed job.

   Two steps are deliberately not plain status buttons:
     - the offer, because it names the pay and the start day
     - the review, because it is a rating with words
   Everything else is one tap. */

/* Mirrors CATEGORIES in backend/models/job.js: the API rejects a category that
   is not on that list, so the two have to be kept in step. */
const CATEGORIES = [
  'Waiter / Waitress',
  'Cook / Kitchen',
  'Cleaner',
  'Driver',
  'Security',
  'Sales / Shop assistant',
  'Cashier',
  'Loader / Labourer',
  'Event staff',
  'Carpenter',
  'Mason / Bricklayer',
  'Electrician',
  'Plumber',
  'Painter',
  'Welder / Metalwork',
  'Mechanic',
  'AC / Fridge technician',
  'Tiler',
  'Tailor / Seamstress',
  'Barber / Hairdresser',
  'Gardener',
  'Handyman / Repairs',
  'Other'
]

/* Quick hires first: a single shift is the common case on this board, so it
   is what the form offers before anything longer. */
const JOB_TYPES = ['One-off shift', 'Casual', 'Part-time', 'Full-time', 'Contract']

const EMPTY_JOB = {
  title: '',
  category: 'Other',
  location: '',
  job_type: 'One-off shift',
  pay: '',
  start_date: '',
  shift: '',
  headcount: 1,
  description: ''
}

const INITIAL_TONES = [
  'bg-tone-info text-info',
  'bg-tone-violet text-violet',
  'bg-tone-brand text-brand',
  'bg-tone-warn text-warn',
  'bg-tone-neutral text-ink-soft'
]

function initials(text = '') {
  return (
    text
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0].toUpperCase())
      .join('') || '?'
  )
}

function toneFor(text = '') {
  let hash = 0
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 9973
  return INITIAL_TONES[hash % INITIAL_TONES.length]
}

export default function Dashboard() {
  const nav = useNavigate()
  const [user, setUser] = useState(null)
  const [jobs, setJobs] = useState([])
  const [summary, setSummary] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [apps, setApps] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_JOB)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [busyId, setBusyId] = useState(null)
  /* the applicant list is paged: twenty at a time, with a way to ask for more */
  const [appPaging, setAppPaging] = useState({ page: 1, total: 0, has_more: false })
  const [moreApps, setMoreApps] = useState(false)
  /* the two dialogs: an offer being written, and a completed job being rated */
  const [offerFor, setOfferFor] = useState(null)
  const [offerForm, setOfferForm] = useState({ pay: '', start_date: '', note: '' })
  const [reviewFor, setReviewFor] = useState(null)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })

  const selected = jobs.find(j => j.id === selectedId) || null

  async function load(selectId) {
    if (!getToken()) {
      nav('/')
      return
    }
    try {
      const me = await api('/auth/me')
      if (isSeeker(me.user)) {
        nav('/find-work')
        return
      }
      if (me.user.role === 'admin') {
        nav('/admin')
        return
      }
      setUser(me.user)
      const [j, s] = await Promise.all([api('/jobs'), api('/dashboard/summary')])
      setJobs(j.jobs)
      setSummary(s.summary)
      const toSelect = selectId || selectedId || j.jobs[0]?.id || null
      setSelectedId(toSelect)
      if (toSelect) {
        await fetchApps(toSelect)
      } else {
        setApps([])
        setAppPaging({ page: 1, total: 0, has_more: false })
      }
    } catch {
      nav('/')
    } finally {
      setLoading(false)
    }
  }

  async function openJob(jobId) {
    setSelectedId(jobId)
    setNote('')
    setError('')
    await fetchApps(jobId)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* a message that clears itself, so it never looks like a permanent state */
  function flash(text) {
    setNote(text)
    setTimeout(() => setNote(''), 3500)
  }

  /* One page of applicants. `append` keeps the twenty already on screen and
     adds the next twenty, so "Show more" does not jump the list. */
  async function fetchApps(jobId, page = 1, append = false) {
    const res = await api(`/jobs/${jobId}/applications?page=${page}&limit=20`)
    setApps(prev => (append ? [...prev, ...res.applications] : res.applications))
    setAppPaging({ page: res.page, total: res.total, has_more: res.has_more })
  }

  async function refreshApps(jobId = selectedId) {
    if (!jobId) return
    await fetchApps(jobId)
  }

  async function loadMoreApps() {
    if (!selectedId || !appPaging.has_more) return
    setMoreApps(true)
    setError('')
    try {
      await fetchApps(selectedId, appPaging.page + 1, true)
    } catch (err) {
      setError(err.message)
    } finally {
      setMoreApps(false)
    }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    clearToken()
    nav('/')
  }

  async function createJob(e) {
    e.preventDefault()
    setError('')
    try {
      const res = await api('/jobs', { method: 'POST', body: JSON.stringify(form) })
      setShowForm(false)
      setForm(EMPTY_JOB)
      await load(res.job.id)
      flash('Job posted. It is live on the board now.')
    } catch (err) {
      setError(err.message)
    }
  }

  async function setJobStatus(id, status) {
    setError('')
    try {
      await api(`/jobs/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      await load(id)
    } catch (err) {
      setError(err.message)
    }
  }

  /* shortlist / contacted / new / rejected — the plain moves */
  async function setAppStatus(id, status) {
    setBusyId(id)
    setError('')
    try {
      await api(`/applications/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      await refreshApps()
      flash(`Marked ${STATUS_LABELS[status].toLowerCase()}.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  function openOffer(application) {
    setOfferFor(application)
    setOfferForm({
      pay: application.offer?.pay || selected?.pay || '',
      start_date: application.offer?.start_date || selected?.start_date || '',
      note: ''
    })
    setError('')
  }

  async function sendOffer(e) {
    e.preventDefault()
    if (!offerFor) return
    setBusyId(offerFor.id)
    setError('')
    try {
      await api(`/applications/${offerFor.id}/offer`, {
        method: 'POST',
        body: JSON.stringify(offerForm)
      })
      setOfferFor(null)
      await refreshApps()
      flash('Offer sent. They accept or decline it from their page.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function confirmHire(application) {
    setBusyId(application.id)
    setError('')
    try {
      await api(`/applications/${application.id}/confirm`, { method: 'POST' })
      await refreshApps()
      flash(`${application.name} is hired.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function completeJob(application) {
    if (!window.confirm(`Mark the work with ${application.name} as complete?`)) return
    setBusyId(application.id)
    setError('')
    try {
      await api(`/applications/${application.id}/complete`, { method: 'POST' })
      await refreshApps()
      flash('Marked complete. You can leave a review now.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function submitReview(e) {
    e.preventDefault()
    if (!reviewFor) return
    setBusyId(reviewFor.id)
    setError('')
    try {
      await api(`/applications/${reviewFor.id}/review`, {
        method: 'POST',
        body: JSON.stringify(reviewForm)
      })
      setReviewFor(null)
      setReviewForm({ rating: 5, comment: '' })
      await refreshApps()
      flash('Review saved. Thank you.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function copyLink() {
    if (!selected) return
    const url = `${window.location.origin}/jobs/${selected.id}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copy this application link:', url)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen px-6 py-12">
        <div className="mx-auto max-w-6xl">
          <div className="neu-sm h-8 w-44 animate-pulse rounded-xl" />
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="neu-sm h-24 animate-pulse rounded-xl" />
            ))}
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
            <div className="neu-sm h-64 animate-pulse rounded-xl" />
            <div className="neu-sm h-96 animate-pulse rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  const statCards = summary
    ? [
        { label: 'Jobs posted', value: summary.jobs, hint: 'All roles' },
        { label: 'Open jobs', value: summary.openJobs, hint: 'Accepting applicants' },
        { label: 'Applicants', value: summary.applications, hint: 'Across every job' },
        { label: 'Needs review', value: summary.newApplications, hint: 'Still marked new', accent: true }
      ]
    : []

  return (
    <div className="min-h-screen">
      <div className="lg:grid lg:grid-cols-[262px_minmax(0,1fr)]">
        {/* ---------------------------------------------------------- sidebar */}
        <aside className="sticky top-0 hidden h-screen flex-col gap-6 px-5 py-6 lg:flex">
          <div className="flex items-center gap-2">
            <Brand size="md" />
            <div className="ml-auto text-[11px] font-medium text-ink-muted">Employer</div>
          </div>

          <div className="neu-inset rounded-xl p-4">
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${toneFor(
                  user?.name || ''
                )}`}
              >
                {initials(user?.name)}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="truncate text-[13px] font-semibold text-ink">{user?.name}</span>
                  {user?.verified && <span className="text-[11px] text-brand" title="Verified business">✓</span>}
                </div>
                <div className="truncate text-[11px] text-ink-muted">{user?.email}</div>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              Pipeline
            </div>
            <ul className="space-y-2">
              {['new', 'shortlisted', 'contacted', 'offer_sent', 'offer_accepted', 'hired', 'completed'].map(s => (
                <li key={s} className="flex items-center gap-2.5 text-[13px] font-medium text-ink-soft">
                  <span className={`h-1.5 w-1.5 rounded-full ${DOT[s]}`} />
                  {STATUS_LABELS[s]}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-auto space-y-2">
            <Link to="/workers" className="neu-btn neu-btn-between w-full rounded-xl">
              Find a worker
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-3.5 w-3.5">
                <path d="M6 12l4-4-4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <Link to="/profile" className="neu-btn w-full rounded-xl">
              <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M10 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM4 17a6 6 0 0112 0" strokeLinecap="round" /></svg>
              Business profile
            </Link>
            <button onClick={logout} className="neu-btn w-full rounded-xl">
              <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M8 4H5a1 1 0 00-1 1v10a1 1 0 001 1h3M13 14l4-4-4-4M17 10H8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Log out
            </button>
          </div>
        </aside>

        <div className="neu-rail min-w-0">
          {/* --------------------------------------------------- mobile topbar */}
          <header className="glass-bar sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-3 lg:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <Brand size="sm" />
              <span className="hidden truncate text-[11px] text-ink-muted min-[400px]:inline">{user?.name}</span>
            </div>
            <div className="ml-auto flex shrink-0 gap-1.5">
              <Link to="/workers" className="neu-btn neu-btn-sm rounded-lg">
                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M13 7a3 3 0 11-6 0 3 3 0 016 0zM4 17a6 6 0 0112 0" strokeLinecap="round" /></svg>
                Workers
              </Link>
              <button onClick={logout} className="neu-btn neu-btn-sm rounded-lg">
                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M8 4H5a1 1 0 00-1 1v10a1 1 0 001 1h3M13 14l4-4-4-4M17 10H8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Log out
              </button>
            </div>
          </header>

          <main className="mx-auto max-w-6xl px-5 py-7 sm:px-8 sm:py-9">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">Jobs</h1>
                <p className="mt-1 text-sm text-ink-muted">
                  Post a role, share the link, and take one person from applicant to hired.
                </p>
              </div>
              <button onClick={() => setShowForm(v => !v)} className="neu-primary rounded-xl">
                <span className="text-base leading-none">+</span>
                Post a job
              </button>
            </div>

            {user?.is_guest && (
              <div className="neu-inset mb-6 rounded-xl px-4 py-3 text-[13px] text-ink-soft">
                You are posting as a guest. Your jobs and applicants stay on this device's browser.
                {' '}
                <Link to="/profile" className="font-semibold text-brand hover:underline">
                  Set a password
                </Link>{' '}
                to keep access from any device.
              </div>
            )}

            {summary && (
              <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                {statCards.map(card => (
                  <div key={card.label} className="neu rounded-xl p-4">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-semibold tracking-tight text-ink">{card.value}</span>
                      {card.accent && card.value > 0 && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
                    </div>
                    <div className="mt-1 text-[13px] font-semibold text-ink-soft">{card.label}</div>
                    <div className="mt-0.5 text-[11px] text-ink-faint">{card.hint}</div>
                  </div>
                ))}
              </div>
            )}

            {note && <p className="neu-inset mb-4 rounded-xl px-4 py-2.5 text-sm font-medium text-brand">{note}</p>}
            {error && <p className="neu-inset mb-4 rounded-xl px-4 py-2.5 text-sm font-medium text-danger">{error}</p>}

            <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start">
              {/* ------------------------------------------------ job list */}
              <section className="min-w-0">
                <div className="mb-3 flex items-center justify-between px-1">
                  <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Your jobs</h2>
                  <span className="text-[11px] font-semibold text-ink-faint">{jobs.length}</span>
                </div>

                {showForm && (
                  <form onSubmit={createJob} className="neu mb-3 space-y-2.5 rounded-xl p-4">
                    <div className="mb-1 text-sm font-semibold text-ink">New job</div>
                    <label htmlFor="dash-job-title" className="sr-only">
                      Job title
                    </label>
                    <input
                      id="dash-job-title"
                      className="field rounded-xl"
                      placeholder="Job title, e.g. Weekend waiter"
                      value={form.title}
                      onChange={e => setForm({ ...form, title: e.target.value })}
                      required
                    />
                    <label htmlFor="dash-job-category" className="sr-only">
                      Category
                    </label>
                    <select
                      id="dash-job-category"
                      className="field rounded-xl"
                      value={form.category}
                      onChange={e => setForm({ ...form, category: e.target.value })}
                    >
                      {CATEGORIES.map(c => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <label htmlFor="dash-job-location" className="sr-only">
                      Location
                    </label>
                    <input
                      id="dash-job-location"
                      className="field rounded-xl"
                      placeholder="Location (e.g. Osu, Accra)"
                      value={form.location}
                      onChange={e => setForm({ ...form, location: e.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        id="dash-job-type"
                        aria-label="Job type"
                        className="field rounded-xl"
                        value={form.job_type}
                        onChange={e => setForm({ ...form, job_type: e.target.value })}
                      >
                        {JOB_TYPES.map(t => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <input
                        id="dash-job-pay"
                        aria-label="Pay"
                        className="field rounded-xl"
                        placeholder="Pay, e.g. GHS 150/day"
                        value={form.pay}
                        onChange={e => setForm({ ...form, pay: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="dash-job-day"
                        aria-label="Day"
                        className="field rounded-xl"
                        placeholder="Day, e.g. Saturday"
                        value={form.start_date}
                        onChange={e => setForm({ ...form, start_date: e.target.value })}
                      />
                      <input
                        id="dash-job-shift"
                        aria-label="Shift"
                        className="field rounded-xl"
                        placeholder="Shift, e.g. 6pm – 11pm"
                        value={form.shift}
                        onChange={e => setForm({ ...form, shift: e.target.value })}
                      />
                    </div>
                    <div>
                      <label htmlFor="dash-job-headcount" className="mb-1 block text-[11px] font-medium text-ink-muted">
                        People needed
                      </label>
                      <input
                        id="dash-job-headcount"
                        type="number"
                        min="1"
                        max="100"
                        className="field rounded-xl"
                        value={form.headcount}
                        onChange={e => setForm({ ...form, headcount: Number(e.target.value) || 1 })}
                      />
                    </div>
                    <label htmlFor="dash-job-description" className="sr-only">
                      What the job involves
                    </label>
                    <textarea
                      id="dash-job-description"
                      className="field rounded-xl"
                      rows="3"
                      placeholder="What does the job involve?"
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                    />
                    <div className="flex gap-2 pt-0.5">
                      <button type="submit" className="neu-primary rounded-xl">
                        Create job
                      </button>
                      <button type="button" onClick={() => setShowForm(false)} className="neu-btn rounded-xl">
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5">
                  {jobs.length === 0 && (
                    <div className="neu-inset rounded-xl p-5">
                      <div className="text-sm font-semibold text-ink">No jobs yet</div>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                        Post your first role and the board starts sending you applicants.
                      </p>
                    </div>
                  )}

                  {jobs.map(j => {
                    const active = selectedId === j.id
                    return (
                      <button
                        key={j.id}
                        onClick={() => openJob(j.id)}
                        className={`w-full rounded-xl p-4 text-left transition-shadow duration-200 ${
                          active ? 'neu-inset' : 'neu-sm hover:text-ink'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-[14px] font-semibold text-ink">{j.title}</div>
                            <div className="mt-0.5 truncate text-[11px] text-ink-muted">
                              {[j.location || 'Location not set', j.category, j.start_date || j.shift]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              j.moderation === 'removed'
                                ? 'text-warn'
                                : j.status === 'open'
                                  ? 'text-brand'
                                  : 'text-ink-muted'
                            }`}
                          >
                            <span
                              className={`h-1 w-1 rounded-full ${
                                j.moderation === 'removed'
                                  ? 'bg-warn'
                                  : j.status === 'open'
                                    ? 'bg-accent'
                                    : 'bg-line'
                              }`}
                            />
                            {j.moderation === 'removed' ? 'removed' : j.status}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                          <span className="neu-chip inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-tone-neutral px-1 font-semibold text-ink-soft">
                            {j.applicant_count}
                          </span>
                          applicant{j.applicant_count == 1 ? '' : 's'}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>

              {/* --------------------------------------------------- detail */}
              <section className="min-w-0">
                {!selected ? (
                  <div className="neu-inset flex min-h-[340px] items-center justify-center rounded-xl p-8 text-center">
                    <div className="max-w-xs">
                      <div className="neu-sm mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl text-ink-muted">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
                          <rect x="3" y="7" width="18" height="13" rx="2" />
                          <path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7" strokeLinecap="round" />
                        </svg>
                      </div>
                      <div className="text-[15px] font-semibold text-ink">Select a job</div>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                        Pick a role on the left to see its applicants and move them along.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="neu rounded-xl p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[18px] font-semibold tracking-tight text-ink">{selected.title}</h2>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              selected.status === 'open' ? 'text-brand' : 'text-ink-muted'
                            }`}
                          >
                            <span
                              className={`h-1 w-1 rounded-full ${
                                selected.status === 'open' ? 'bg-accent' : 'bg-line'
                              }`}
                            />
                            {selected.status}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] text-ink-muted">
                          {[selected.location, selected.job_type, selected.pay].filter(Boolean).join(' · ') ||
                            'No extra details'}
                        </p>
                        <p className="mt-1 text-[12px] text-ink-faint">
                          {[
                            selected.category,
                            selected.start_date && `Starts ${selected.start_date}`,
                            selected.shift && `Shift ${selected.shift}`,
                            `${selected.headcount} needed`
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button onClick={copyLink} className="neu-btn neu-btn-sm rounded-xl">
                          {copied ? 'Copied' : 'Copy link'}
                        </button>
                        {selected.status === 'open' ? (
                          <button
                            onClick={() => setJobStatus(selected.id, 'closed')}
                            className="neu-btn neu-btn-sm rounded-xl"
                          >
                            Close job
                          </button>
                        ) : (
                          <button onClick={() => setJobStatus(selected.id, 'open')} className="neu-primary rounded-xl">
                            Reopen job
                          </button>
                        )}
                      </div>
                    </div>

                    {selected.moderation === 'removed' && (
                      <p className="neu-inset mt-4 rounded-xl px-3 py-2 text-[12px] font-medium text-warn">
                        An admin took this job off the board
                        {selected.moderation_note ? `: ${selected.moderation_note}` : '.'} Only you can see it.
                      </p>
                    )}

                    {selected.description && (
                      <p className="mt-4 whitespace-pre-line text-[13px] leading-relaxed text-ink-soft">
                        {selected.description}
                      </p>
                    )}

                    <div className="neu-inset mt-4 flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-[12px]">
                      <span className="font-medium text-ink-faint">Public link</span>
                      <Link
                        to={`/jobs/${selected.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-brand hover:underline"
                      >
                        /jobs/{selected.id}
                      </Link>
                    </div>

                    <div className="mt-5 border-t border-hairline pt-5">
                      <div className="mb-4 flex items-center justify-between gap-2 px-1">
                        <h3 className="text-[13px] font-semibold text-ink">Applicants</h3>
                        <div className="flex items-center gap-2">
                          {appPaging.has_more && (
                            <button
                              type="button"
                              onClick={loadMoreApps}
                              disabled={moreApps}
                              className="neu-btn neu-btn-xs rounded-lg"
                            >
                              {moreApps ? 'Loading…' : 'Show more'}
                            </button>
                          )}
                          <span className="neu-inset rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                            {appPaging.total || apps.length}
                          </span>
                        </div>
                      </div>

                      {apps.length === 0 ? (
                        <div className="neu-inset rounded-xl p-6 text-center">
                          <div className="text-[13px] font-semibold text-ink">No applications yet</div>
                          <p className="mx-auto mt-1 max-w-xs text-[12px] leading-relaxed text-ink-muted">
                            Copy the apply link and share it on WhatsApp, or hand it to walk-in candidates.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {apps.map(a => (
                            <div key={a.id} className="neu-sm rounded-xl p-4">
                              <div className="flex items-start gap-3">
                                <span
                                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${toneFor(
                                    a.name
                                  )}`}
                                >
                                  {initials(a.name)}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="truncate text-[13px] font-semibold text-ink">{a.name}</div>
                                      <div className="text-[11px] text-ink-muted">
                                        {a.phone}
                                        {a.location ? ` · ${a.location}` : ''}
                                      </div>
                                    </div>
                                    <span
                                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        STATUS_TEXT[a.status] || 'text-ink-muted'
                                      }`}
                                    >
                                      <span className={`h-1 w-1 rounded-full ${DOT[a.status] || 'bg-line'}`} />
                                      {STATUS_LABELS[a.status] || a.status}
                                    </span>
                                  </div>

                                  {(a.experience || a.message) && (
                                    <div className="mt-2 space-y-1">
                                      {a.experience && (
                                        <p className="text-[12px] leading-relaxed text-ink-soft">
                                          <span className="font-semibold text-ink-soft">Experience:</span>{' '}
                                          {a.experience}
                                        </p>
                                      )}
                                      {a.message && (
                                        <p className="text-[12px] leading-relaxed text-ink-soft">
                                          <span className="font-semibold text-ink-soft">Note:</span> {a.message}
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {a.offer && (
                                    <div className="neu-inset mt-2 rounded-xl px-3 py-2 text-[12px] text-ink-soft">
                                      <span className="font-semibold text-ink-soft">Offer:</span> {a.offer.pay}
                                      {a.offer.start_date ? ` · starts ${a.offer.start_date}` : ''}
                                      {a.offer.note ? ` · ${a.offer.note}` : ''}
                                    </div>
                                  )}

                                  <div className="mt-2 text-[11px] text-ink-faint">
                                    Applied {new Date(a.created_at).toLocaleDateString()}
                                  </div>

                                  {/* the moves that fit the current status */}
                                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                    {EMPLOYER_SETTABLE.map(s => {
                                      const isActive = a.status === s
                                      return (
                                        <button
                                          key={s}
                                          onClick={() => setAppStatus(a.id, s)}
                                          disabled={isActive || busyId === a.id}
                                          className={`rounded-lg transition-shadow ${
                                            isActive
                                              ? `neu-inset-deep neu-btn-xs font-semibold ${STATUS_TEXT[s]}`
                                              : 'neu-btn neu-btn-xs'
                                          }`}
                                        >
                                          {STATUS_LABELS[s]}
                                        </button>
                                      )
                                    })}

                                    {['new', 'shortlisted', 'contacted', 'offer_declined'].includes(a.status) && (
                                      <button
                                        onClick={() => openOffer(a)}
                                        disabled={busyId === a.id}
                                        className="neu-primary neu-btn-xs rounded-lg"
                                      >
                                        Send offer
                                      </button>
                                    )}

                                    {a.status === 'offer_sent' && (
                                      <span className="neu-inset neu-btn-xs rounded-lg font-medium text-info">
                                        Waiting for their answer
                                      </span>
                                    )}

                                    {a.status === 'offer_accepted' && (
                                      <button
                                        onClick={() => confirmHire(a)}
                                        disabled={busyId === a.id}
                                        className="neu-primary neu-btn-xs rounded-lg"
                                      >
                                        Confirm hire
                                      </button>
                                    )}

                                    {a.status === 'hired' && (
                                      <button
                                        onClick={() => completeJob(a)}
                                        disabled={busyId === a.id}
                                        className="neu-primary neu-btn-xs rounded-lg"
                                      >
                                        Mark work complete
                                      </button>
                                    )}

                                    {a.status === 'completed' && !a.employer_reviewed && (
                                      <button
                                        onClick={() => {
                                          setReviewFor(a)
                                          setReviewForm({ rating: 5, comment: '' })
                                        }}
                                        className="neu-primary neu-btn-xs rounded-lg"
                                      >
                                        Rate this worker
                                      </button>
                                    )}

                                    {a.status === 'completed' && a.employer_reviewed && (
                                      <span className="neu-inset neu-btn-xs rounded-lg font-medium text-brand">
                                        Reviewed ✓
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </main>
        </div>
      </div>

      {/* ------------------------------------------------------ offer dialog */}
      {offerFor && (
        <Modal title="Send a hiring offer" subtitle={`${offerFor.name} · ${selected?.title || ''}`} onClose={() => setOfferFor(null)}>
          <form onSubmit={sendOffer} className="space-y-3.5">
            <div>
              <label htmlFor="offer-pay" className="mb-2 block text-sm font-medium text-ink-soft">
                Pay
              </label>
              <input
                id="offer-pay"
                className="field rounded-xl"
                value={offerForm.pay}
                onChange={e => setOfferForm({ ...offerForm, pay: e.target.value })}
                placeholder="e.g. GHS 150 for the day"
                required
              />
            </div>
            <div>
              <label htmlFor="offer-start" className="mb-2 block text-sm font-medium text-ink-soft">
                Start <span className="font-normal text-ink-faint">optional</span>
              </label>
              <input
                id="offer-start"
                className="field rounded-xl"
                value={offerForm.start_date}
                onChange={e => setOfferForm({ ...offerForm, start_date: e.target.value })}
                placeholder="e.g. Saturday 6pm"
              />
            </div>
            <div>
              <label htmlFor="offer-note" className="mb-2 block text-sm font-medium text-ink-soft">
                Note <span className="font-normal text-ink-faint">optional</span>
              </label>
              <textarea
                id="offer-note"
                className="field rounded-xl"
                rows="3"
                value={offerForm.note}
                onChange={e => setOfferForm({ ...offerForm, note: e.target.value })}
                placeholder="e.g. Bring your own apron. Paid at the end of the shift."
              />
            </div>
            {error && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{error}</p>}
            <button type="submit" disabled={busyId === offerFor.id} className="neu-primary w-full rounded-xl">
              {busyId === offerFor.id ? 'Sending…' : 'Send offer'}
            </button>
            <p className="text-center text-[11px] text-ink-faint">
              They accept or decline it before you can confirm the hire.
            </p>
          </form>
        </Modal>
      )}

      {/* ----------------------------------------------------- review dialog */}
      {reviewFor && (
        <Modal
          title="Rate the work"
          subtitle={`${reviewFor.name} · ${selected?.title || ''}`}
          onClose={() => setReviewFor(null)}
        >
          <form onSubmit={submitReview} className="space-y-3.5">
            <div>
              <div className="mb-2 block text-sm font-medium text-ink-soft">Rating</div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                    aria-pressed={reviewForm.rating === n}
                    aria-label={`${n} star${n === 1 ? '' : 's'}`}
                    className={`h-10 w-10 rounded-xl text-lg leading-none transition-colors duration-200 ${
                      n <= reviewForm.rating ? 'neu-inset-deep text-warn' : 'neu-btn text-line'
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="review-comment" className="mb-2 block text-sm font-medium text-ink-soft">
                Comment <span className="font-normal text-ink-faint">optional</span>
              </label>
              <textarea
                id="review-comment"
                className="field rounded-xl"
                rows="3"
                maxLength="500"
                value={reviewForm.comment}
                onChange={e => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="e.g. Punctual and friendly. Would hire again."
              />
            </div>
            {error && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{error}</p>}
            <button type="submit" disabled={busyId === reviewFor.id} className="neu-primary w-full rounded-xl">
              {busyId === reviewFor.id ? 'Saving…' : 'Save review'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}

/* A small centered dialog. Escape and the backdrop both close it, and the
   page behind is locked so a phone does not scroll away underneath. */
function Modal({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/30 p-4 py-10 "
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="neu relative w-full max-w-sm rounded-xl p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
            {subtitle && <p className="mt-1 truncate text-sm text-ink-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="neu-sm inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors duration-200 hover:text-brand"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  )
}
