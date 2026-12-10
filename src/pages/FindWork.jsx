import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { isSeeker } from '../lib/roles'
import { clearToken, getToken } from '../lib/session.js'
import { JobCard } from '../components/Cards.jsx'
import { STATUS_LABELS, STATUS_TEXT, DOT } from '../lib/stages.js'

/* The job seeker's page: open roles to apply to, offers waiting for an
   answer, and every application with its current stage. */

import Brand from '../components/Brand.jsx'

export default function FindWork() {
  const nav = useNavigate()
  const [searchParams] = useSearchParams()
  const [user, setUser] = useState(null)
  const [jobs, setJobs] = useState([])
  /* the landing page can send a role and an area in the address */
  const [jobQuery, setJobQuery] = useState(() => searchParams.get('q') || '')
  const [jobPlace, setJobPlace] = useState(() => searchParams.get('place') || '')
  const [apps, setApps] = useState([])
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  /* open roles arrive twenty-four at a time */
  const [jobPaging, setJobPaging] = useState({ page: 1, total: 0, has_more: false })
  const [moreJobs, setMoreJobs] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  /* the role the seeker is about to apply to, plus the area they are applying from */
  const [target, setTarget] = useState(null)
  const [place, setPlace] = useState(() => localStorage.getItem('hl_location') || '')
  const [placeError, setPlaceError] = useState('')
  /* the number the business will call: read from the account, asked for
     once if the account does not have one yet */
  const [phone, setPhone] = useState(() => localStorage.getItem('hl_phone') || '')
  const [phoneError, setPhoneError] = useState('')
  /* the profile prompt stays until the details are in, or until the person
     puts it away for this visit */
  const [promptHidden, setPromptHidden] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        /* A visitor who is not signed in still gets the open roles: the board
           is public. Before, the failed account call sent them home, so the
           jobs that were seeded for them were never on screen. */
        let me = null
        if (getToken()) {
          try {
            me = await api('/auth/me')
          } catch {
            me = null
          }
        }

        if (me && !isSeeker(me.user)) {
          nav('/dashboard')
          return
        }

        if (cancelled) return
        if (me) {
          setUser(me.user)
          setPhone(prev => prev || me.user.phone || '')
        }

        const [j, a, o] = await Promise.all([
          api('/public/jobs'),
          me ? api('/my/applications') : null,
          me ? api('/my/offers') : null
        ])
        if (cancelled) return
        setJobs(j.jobs)
        setJobPaging({ page: j.page || 1, total: j.total || j.jobs.length, has_more: Boolean(j.has_more) })
        setApps(a ? a.applications : [])
        setOffers(o ? o.offers : [])
      } catch (err) {
        /* An empty board beats a silent trip to the home page. */
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [nav])

  async function loadMoreJobs() {
    if (!jobPaging.has_more) return
    setMoreJobs(true)
    setError('')
    try {
      const res = await api(`/public/jobs?page=${jobPaging.page + 1}`)
      setJobs(prev => [...prev, ...res.jobs])
      setJobPaging({ page: res.page, total: res.total, has_more: res.has_more })
    } catch (err) {
      setError(err.message)
    } finally {
      setMoreJobs(false)
    }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    /* drops the token and the details cached from this account's last apply */
    clearToken()
    setUser(null)
    setPhone('')
    nav('/')
  }

  /* one tap opens a small box: the only thing we still need is the area they live in */
  function apply(job) {
    setNote('')
    setError('')
    setPlaceError('')
    setPhoneError('')
    /* Fill the box from the profile, so a worker who saved an area and a
       number really does apply in one tap instead of retyping them. */
    if (!place.trim() && user?.area) setPlace(user.area)
    if (!phone.trim() && user?.phone) setPhone(user.phone)
    setTarget(job)
  }

  async function confirmApply() {
    const location = place.trim()
    const number = phone.trim()
    const reachedOn = number || user?.phone || ''
    if (!location) {
      setPlaceError('Add the area you would be travelling from.')
      return
    }
    if (!reachedOn) {
      setPhoneError('Add a phone number so the business can call you.')
      return
    }
    const job = target
    setBusyId(job.id)
    setPlaceError('')
    setPhoneError('')
    try {
      await api(`/jobs/${job.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ location, phone: number })
      })
      localStorage.setItem('hl_location', location)
      if (number) {
        localStorage.setItem('hl_phone', number)
        /* the backend saves the number on the account too, so this page
           stops asking for it on the next application */
        setUser(u => (u ? { ...u, phone: u.phone || number } : u))
      }
      const a = await api('/my/applications')
      setApps(a.applications)
      setNote(`Application sent to ${job.business_name} from ${location}. They will call you on ${reachedOn}.`)
      setTarget(null)
    } catch (err) {
      setPlaceError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  /* answering an offer is the one action that changes a match, so it is
     confirmed first: a stray tap should not decline a job. */
  async function respond(offer, accept) {
    if (!accept && !window.confirm(`Decline the offer from ${offer.business_name}?`)) return
    setBusyId(offer.id)
    setError('')
    setNote('')
    try {
      await api(`/applications/${offer.id}/offer/respond`, {
        method: 'POST',
        body: JSON.stringify({ accept })
      })
      const [a, o] = await Promise.all([api('/my/applications'), api('/my/offers')])
      setApps(a.applications)
      setOffers(o.offers)
      setNote(
        accept
          ? 'Offer accepted. The business confirms the hire next.'
          : 'Offer declined. The business has been told.'
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen px-6 py-12">
        <div className="mx-auto max-w-6xl">
          <div className="neu-sm h-8 w-52 animate-pulse rounded-xl" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map(i => (
              <div key={i} className="neu-sm h-52 animate-pulse rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  const appliedIds = new Set(apps.map(a => a.job_id))
  const waiting = offers.filter(o => o.status === 'offer_sent')
  const hiredCount = apps.filter(a => a.status === 'hired' || a.status === 'completed').length

  const q = jobQuery.trim().toLowerCase()
  const placeQuery = jobPlace.trim().toLowerCase()
  const visibleJobs = jobs.filter(job => {
    const roleText = [job.title, job.business_name, job.location, job.category, job.job_type]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    const placeText = [job.location, job.business_name]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return (!q || roleText.includes(q)) && (!placeQuery || placeText.includes(placeQuery))
  })

  /* A new worker can reach this page with an empty profile. Name what is
     missing, because an empty profile sits on the board with nothing for a
     business to read. */
  const missing = []
  if (user && !user.area) missing.push('the area you live in')
  if (user && (user.skills || []).length === 0) missing.push('the work you can do')
  if (user && !user.avatar_url) missing.push('a photo')
  const showPrompt = missing.length > 0 && !promptHidden
  const missingText =
    missing.length > 1 ? `${missing.slice(0, -1).join(', ')} and ${missing[missing.length - 1]}` : missing[0]

  return (
    <div className="min-h-screen">
      <header className="glass-bar sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Brand size="md" />
          <div className="flex items-center gap-2">
            {user && (
              <span className="neu-inset hidden rounded-full px-3 py-1.5 text-[11px] font-semibold text-ink-soft sm:inline-flex">
                Job seeker
              </span>
            )}
            {user ? (
              <>
                <Link to="/profile" className="neu-btn neu-btn-xs rounded-xl">
                  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M10 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM4 17a6 6 0 0112 0" strokeLinecap="round" /></svg>
                  My profile
                </Link>
                <button onClick={logout} className="neu-btn neu-btn-xs rounded-xl">
                  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M8 4H5a1 1 0 00-1 1v10a1 1 0 001 1h3M13 14l4-4-4-4M17 10H8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  Log out
                </button>
              </>
            ) : (
              <button onClick={() => nav('/')} className="neu-btn neu-btn-xs rounded-xl">
                Log in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {showPrompt && (
          <section className="neu rise mb-6 flex flex-col gap-3 rounded-xl px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-ink">Finish your profile</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                Businesses read your profile before they offer work. Add {missingText} so they can find you.
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link to="/profile" className="neu-primary rounded-xl px-4 py-2 text-sm font-semibold">
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M10 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM4 17a6 6 0 0112 0" strokeLinecap="round" /></svg>
                Finish my profile
              </Link>
              <button
                onClick={() => setPromptHidden(true)}
                className="neu-btn rounded-xl px-4 py-2 text-sm font-semibold"
              >
                Not now
              </button>
            </div>
          </section>
        )}
        <div className="rise flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">Shifts near you</h1>
            <p className="mt-1 text-sm text-ink-muted">
              Most of these start this week. Apply in a tap — your name and number travel with you.
            </p>
          </div>
        </div>

        {user && (
          <div className="neu mt-6 flex flex-wrap items-center gap-4 rounded-xl p-5">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <span className="neu-inset inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-brand">
                {(user.full_name || user.email || '?')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map(w => w[0].toUpperCase())
                  .join('')}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold text-ink">{user.full_name || 'Your profile'}</div>
                <div className="truncate text-[12px] text-ink-muted">{user.phone || user.email}</div>
              </div>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <span className="neu-inset flex-1 rounded-xl px-3 py-2 text-center sm:flex-none">
                <span className="block text-base font-semibold leading-none text-ink">{apps.length}</span>
                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                  Applied
                </span>
              </span>
              <span className="neu-inset flex-1 rounded-xl px-3 py-2 text-center sm:flex-none">
                <span className="block text-base font-semibold leading-none text-brand">{hiredCount}</span>
                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                  Hired
                </span>
              </span>
            </div>
          </div>
        )}

        {note && <p className="neu-inset mt-4 rounded-xl px-4 py-3 text-sm font-medium text-brand">{note}</p>}
        {error && <p className="neu-inset mt-4 rounded-xl px-4 py-3 text-sm font-medium text-danger">{error}</p>}

        {/* ---------------------------------------------- offers to answer */}
        {waiting.length > 0 && (
          <section className="mt-6">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">
                Offers waiting for you
              </h2>
              <span className="text-[11px] font-semibold text-brand">{waiting.length}</span>
            </div>
            <div className="space-y-2.5">
              {waiting.map(o => (
                <div key={o.id} className="neu rounded-xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-ink">{o.title}</span>
                        <span className="neu-inset rounded-full px-2 py-0.5 text-[10px] font-semibold text-brand">
                          Offer
                        </span>
                      </div>
                      <div className="mt-0.5 text-[12px] text-ink-muted">
                        {[o.business_name, o.location].filter(Boolean).join(' · ')}
                      </div>
                      <div className="mt-2 text-[13px] font-semibold text-ink">
                        {o.offer?.pay}
                        {o.offer?.start_date ? ` · starts ${o.offer.start_date}` : ''}
                      </div>
                      {o.offer?.note && (
                        <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{o.offer.note}</p>
                      )}
                    </div>
                    <div className="flex w-full gap-2 sm:w-auto">
                      <button
                        onClick={() => respond(o, true)}
                        disabled={busyId === o.id}
                        className="neu-primary flex-1 rounded-xl sm:flex-none"
                      >
                        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        {busyId === o.id ? 'Sending…' : 'Accept offer'}
                      </button>
                      <button
                        onClick={() => respond(o, false)}
                        disabled={busyId === o.id}
                        className="neu-btn flex-1 rounded-xl sm:flex-none"
                      >
                        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" /></svg>
                        Decline
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                Shifts open now
              </h2>
              <p className="mt-1 text-[12px] text-ink-muted">Filter by role, business, or area.</p>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
              <label htmlFor="job-search" className="sr-only">
                Search jobs
              </label>
              <input
                id="job-search"
                className="field sm:w-64"
                placeholder="Role or business"
                value={jobQuery}
                onChange={e => setJobQuery(e.target.value)}
              />
              <label htmlFor="job-place" className="sr-only">
                Area
              </label>
              <input
                id="job-place"
                className="field sm:w-40"
                placeholder="Area"
                value={jobPlace}
                onChange={e => setJobPlace(e.target.value)}
              />
              <span className="col-span-2 shrink-0 text-[11px] font-medium text-ink-faint sm:col-span-1">
                {visibleJobs.length} of {jobPaging.total || jobs.length}
              </span>
            </div>
          </div>

          {visibleJobs.length === 0 ? (
            <div className="neu-inset rounded-xl p-8 text-center">
              <div className="text-sm font-semibold text-ink">
                {jobs.length === 0 ? 'Nothing open right now' : 'No jobs match that search'}
              </div>
              <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-ink-muted">
                {jobs.length === 0
                  ? 'Check back soon — new roles from local businesses appear here.'
                  : 'Try a shorter word, or clear the search.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleJobs.map(job => (
                <JobCard
                  key={job.id}
                  job={job}
                  action={
                    appliedIds.has(job.id) ? (
                      <div className="flex items-center gap-2">
                        <span className="neu-inset flex-1 rounded-xl px-3 py-2 text-center text-[11px] font-semibold text-brand">
                          Applied
                        </span>
                        <Link to={`/jobs/${job.id}`} className="neu-btn neu-btn-sm rounded-xl">
                          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><circle cx="10" cy="10" r="2.5" /></svg>
                          View
                        </Link>
                      </div>
                    ) : (
                      <button
                        onClick={() => apply(job)}
                        disabled={busyId === job.id}
                        className="neu-primary w-full rounded-xl"
                      >
                        {busyId === job.id ? 'Sending…' : 'Apply'}
                      </button>
                    )
                  }
                />
              ))}
            </div>
          )}

          {jobPaging.has_more && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={loadMoreJobs}
                disabled={moreJobs}
                className="neu-btn rounded-xl"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M10 4v12M4 10h12" strokeLinecap="round" /></svg>
                {moreJobs ? 'Loading…' : 'Show more jobs'}
              </button>
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between px-1">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              Your applications
            </h2>
            <span className="text-[11px] font-semibold text-ink-faint">{apps.length}</span>
          </div>

          {apps.length === 0 ? (
            <div className="neu-inset rounded-xl p-8 text-center">
              <div className="text-sm font-semibold text-ink">No applications yet</div>
              <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-ink-muted">
                Tap “Apply” on a role above and it lands straight with the business.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {apps.map(a => (
                <div key={a.id} className="neu-sm flex flex-wrap items-center gap-3 rounded-xl p-4">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold text-ink">{a.title}</div>
                    <div className="truncate text-[11px] text-ink-muted">
                      {[a.business_name, a.location, a.pay].filter(Boolean).join(' · ')}
                    </div>
                    {a.offer && a.status !== 'new' && (
                      <div className="mt-1 truncate text-[11px] text-brand">
                        Offer: {a.offer.pay}
                        {a.offer.start_date ? ` · ${a.offer.start_date}` : ''}
                      </div>
                    )}
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      STATUS_TEXT[a.status] || 'text-ink-muted'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${DOT[a.status] || 'bg-line'}`} />
                    {STATUS_LABELS[a.status] || a.status}
                  </span>
                  <Link to={`/jobs/${a.job_id}`} className="neu-btn neu-btn-xs rounded-lg">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><circle cx="10" cy="10" r="2.5" /></svg>
                    View role
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {target && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/30 p-4 py-10 "
          onClick={() => (busyId ? null : setTarget(null))}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-title"
            className="neu relative w-full max-w-sm rounded-xl p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="apply-title" className="text-lg font-semibold tracking-tight text-ink">
                  Apply for this role
                </h2>
                <p className="mt-1 truncate text-sm text-ink-muted">
                  {target.title} · {target.business_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTarget(null)}
                aria-label="Close"
                className="neu-sm inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors duration-200 hover:text-brand"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* only asked when the account has no number yet: after this
                the number is saved on the account for next time */}
            {!user?.phone && (
              <div className="mt-5">
                <label htmlFor="findwork-phone" className="mb-2 block text-sm font-medium text-ink-soft">
                  Phone number
                </label>
                <input
                  id="findwork-phone"
                  className="field rounded-xl"
                  value={phone}
                  onChange={e => {
                    setPhone(e.target.value)
                    setPhoneError('')
                  }}
                  placeholder="e.g. 024 111 2233"
                  inputMode="tel"
                  autoComplete="tel"
                />
                <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">
                  {target.business_name} calls this number if they want to talk.
                </p>
              </div>
            )}

            <div className="mt-5">
              <label htmlFor="findwork-place" className="mb-2 block text-sm font-medium text-ink-soft">
                Where do you live?
              </label>
              <input
                id="findwork-place"
                autoFocus
                className="field rounded-xl"
                value={place}
                onChange={e => {
                  setPlace(e.target.value)
                  setPlaceError('')
                }}
                placeholder="e.g. Nima, Accra"
                autoComplete="address-level2"
              />
              <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">
                {target.business_name} uses this to see how far you would travel. It is saved for your next
                application.
              </p>
            </div>

            {phoneError && (
              <p className="neu-inset mt-3 rounded-xl px-3 py-2 text-sm font-medium text-danger">{phoneError}</p>
            )}
            {placeError && (
              <p className="neu-inset mt-3 rounded-xl px-3 py-2 text-sm font-medium text-danger">{placeError}</p>
            )}

            <button
              type="button"
              onClick={confirmApply}
              disabled={busyId === target.id}
              className="neu-primary neu-primary-lg mt-5 w-full rounded-xl"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 10h14M10 3l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {busyId === target.id ? 'Sending…' : 'Send application'}
            </button>
            <button type="button" onClick={() => setTarget(null)} className="neu-btn mt-2 w-full rounded-xl">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
