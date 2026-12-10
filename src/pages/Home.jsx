import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../lib/api'
import Brand from '../components/Brand.jsx'
import { JobCard } from '../components/Cards.jsx'
import { isSeeker, isEmployer } from '../lib/roles.js'
import { setToken, clearToken, getToken } from '../lib/session.js'

const EMPTY_FORM = { business_name: '', full_name: '', phone: '', skills: '', email: '', password: '' }

const STEPS = [
  ['01', 'Post a role', 'Add the shift, the pay, and the area. It goes live on the board right away.'],
  ['02', 'Review people', 'Read applicants, shortlist the best fit, and send an offer with clear terms.'],
  ['03', 'Hire with confidence', 'Confirm the hire, then leave a review when the work is done.']
]

const TRUST = [
  ['Private by default', 'Phone numbers stay private until a worker chooses to share one.'],
  ['No fees for applicants', 'Job seekers never pay to apply or to keep a profile on the board.'],
  ['Clear terms, every time', 'Pay, start day, and shift are agreed before a hire is confirmed.']
]

const POPULAR = ['Cleaner', 'Event staff', 'Cook', 'Mechanic']

export default function Home() {
  const nav = useNavigate()
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('employer')
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [me, setMe] = useState(null)
  const [featuredJobs, setFeaturedJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [search, setSearch] = useState({ q: '', place: '' })

  useEffect(() => {
    if (!getToken()) return
    api('/auth/me')
      .then(res => setMe(res.user))
      .catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    api('/public/jobs')
      .then(res => {
        if (!cancelled) setFeaturedJobs(res.jobs || [])
      })
      .catch(() => {
        if (!cancelled) setFeaturedJobs([])
      })
      .finally(() => {
        if (!cancelled) setJobsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!authOpen) return
    const onKey = e => {
      if (e.key === 'Escape') setAuthOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [authOpen])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = e => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res =
        mode === 'signup'
          ? await api('/auth/signup', {
              method: 'POST',
              body: JSON.stringify({
                name: role === 'employer' ? form.business_name : form.full_name,
                email: form.email,
                password: form.password,
                phone: role === 'seeker' ? form.phone : undefined,
                skills: role === 'seeker' ? form.skills : undefined,
                role: role === 'seeker' ? 'jobseeker' : role
              })
            })
          : await api('/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email: form.email, password: form.password })
            })
      if (res.token) setToken(res.token)
      setMe(res.user)
      setAuthOpen(false)
      setForm(EMPTY_FORM)
      if (mode === 'signup' && isSeeker(res.user)) nav('/find-work')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    clearToken()
    setMe(null)
    setMenuOpen(false)
    nav('/')
  }

  const accountPath = me && (isSeeker(me) ? '/find-work' : me.role === 'admin' ? '/admin' : '/dashboard')
  const accountLabel = me && (isSeeker(me) ? 'Find work' : me.role === 'admin' ? 'Admin console' : 'Dashboard')
  const hideWork = isEmployer(me)

  const switchMode = next => {
    setMode(next)
    setError('')
  }

  function goHire() {
    setMenuOpen(false)
    if (!me) return openAccount('signup', 'employer')
    if (isEmployer(me)) return nav('/dashboard')
    nav('/workers')
  }

  function goFindWork() {
    setMenuOpen(false)
    if (!me) return openAccount('signup', 'seeker')
    if (isSeeker(me)) return nav('/find-work')
    nav('/workers')
  }

  function openAccount(nextMode, nextRole) {
    setMode(nextMode)
    if (nextRole) setRole(nextRole)
    setError('')
    setMenuOpen(false)
    setAuthOpen(true)
  }

  function searchJobs(e) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (search.q.trim()) params.set('q', search.q.trim())
    if (search.place.trim()) params.set('place', search.place.trim())
    nav(`/find-work${params.toString() ? `?${params.toString()}` : ''}`)
  }

  function searchFor(term) {
    nav(`/find-work?q=${encodeURIComponent(term)}`)
  }

  return (
    <div id="top" className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-[#e3efc8] bg-tone-brand">
        <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Brand size="md" />

          <div className="relative z-50 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(v => !v)}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="neu-btn inline-flex h-10 items-center justify-center border-0 px-3"
            >
              {menuOpen ? (
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-30 bg-transparent"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="absolute left-4 right-4 top-[calc(100%+0.5rem)] z-50 rounded-xl bg-white p-2 shadow-md sm:left-auto sm:right-8 sm:w-[340px]">
              <nav id="site-menu" className="space-y-1">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center rounded-lg px-2 py-2.5 text-left text-sm font-medium text-ink-soft hover:bg-surface"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 9.5L10 3l7 6.5V17a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" strokeLinejoin="round" /><path d="M8 18v-5h4v5" strokeLinejoin="round" /></svg>
                Home
              </Link>
              {!hideWork && (
                <button
                  type="button"
                  onClick={goFindWork}
                  className="flex w-full items-center rounded-lg px-2 py-2.5 text-left text-sm font-medium text-ink-soft hover:bg-surface"
                >
                  <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2L17 17" strokeLinecap="round" /></svg>
                  Find work
                </button>
              )}
              <Link
                to="/workers"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center rounded-lg px-2 py-2.5 text-left text-sm font-medium text-ink-soft hover:bg-surface"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M13 7a3 3 0 11-6 0 3 3 0 016 0zM4 17a6 6 0 0112 0" strokeLinecap="round" /></svg>
                Find workers
              </Link>
              <button
                type="button"
                onClick={goHire}
                className="flex w-full items-center rounded-lg px-2 py-2.5 text-left text-sm font-medium text-ink-soft hover:bg-surface"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M10 4v12M4 10h12" strokeLinecap="round" /></svg>
                Post a job
              </button>
              <a
                href="#how-it-works"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center rounded-lg px-2 py-2.5 text-left text-sm font-medium text-ink-soft hover:bg-surface"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="10" cy="10" r="7" /><path d="M10 9v5M10 6.5h.01" strokeLinecap="round" /></svg>
                About
              </a>

              <div className="my-2 h-px bg-line" />
              {!me ? (
                <div className="flex gap-2 px-2">
                  <button
                    type="button"
                    onClick={() => openAccount('login')}
                    className="flex-1 rounded-lg bg-surface px-3 py-2 text-center text-sm font-medium text-ink hover:bg-tone-brand"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => openAccount('signup')}
                    className="flex-1 rounded-lg bg-brand px-3 py-2 text-center text-sm font-medium text-white hover:opacity-90"
                  >
                    Sign up
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center rounded-lg px-2 py-2.5">
                    <span className="truncate text-sm font-semibold text-ink">
                      {me.full_name || me.name || me.business_name || me.email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      nav(accountPath)
                    }}
                    className="flex w-full items-center rounded-lg px-2 py-2.5 text-left text-sm font-medium text-ink-soft hover:bg-surface"
                  >
                    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M10 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM4 17a6 6 0 0112 0" strokeLinecap="round" /></svg>
                    {accountLabel}
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="flex w-full items-center rounded-lg px-2 py-2.5 text-left text-sm font-medium text-ink-soft hover:bg-surface hover:text-danger"
                  >
                    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M8 4H5a1 1 0 00-1 1v10a1 1 0 001 1h3M13 14l4-4-4-4M17 10H8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    Log out
                  </button>
                </>
              )}
              </nav>
            </div>
          </>
        )}
      </header>

      <main>
        {/* Hero: two-column layout with text/search on the left and a photo on the right. */}
        <section className="mt-6 mx-4 rounded-2xl bg-[#f4f8ed] shadow-sm sm:mx-6 lg:mx-8 overflow-hidden">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <h1 className="text-4xl font-bold tracking-tight text-[#171917] sm:text-5xl lg:text-6xl">
                  Find local people.
                  <br />
                  <span className="text-[#4d7c0f]">Get work done.</span>
                </h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-[#737873]">
                  QuickHire connects neighbourhood businesses with reliable local workers. Find opportunities, hire skilled people and get work done faster, right where you are.
                </p>

                <form
                  onSubmit={searchJobs}
                  className="mt-8 flex flex-col gap-2 rounded-2xl border border-[#e7e9e4] bg-white p-2 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2">
                    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-[#9a9e98]" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <circle cx="9" cy="9" r="5.5" />
                      <path d="M13.2 13.2L17 17" strokeLinecap="round" />
                    </svg>
                    <input
                      className="w-full bg-transparent text-sm text-[#171917] outline-none placeholder:text-[#9a9e98]"
                      placeholder="Job title or skill"
                      aria-label="Job title or skill"
                      value={search.q}
                      onChange={e => setSearch({ ...search, q: e.target.value })}
                    />
                  </div>
                  <div className="hidden h-7 w-px bg-[#e7e9e4] sm:block" />
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2">
                    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-[#9a9e98]" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path d="M10 17s5-4.2 5-8a5 5 0 10-10 0c0 3.8 5 8 5 8z" strokeLinejoin="round" />
                      <circle cx="10" cy="9" r="1.8" />
                    </svg>
                    <input
                      className="w-full bg-transparent text-sm text-[#171917] outline-none placeholder:text-[#9a9e98]"
                      placeholder="Area, e.g. Osu"
                      aria-label="Area"
                      value={search.place}
                      onChange={e => setSearch({ ...search, place: e.target.value })}
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#4d7c0f] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3f6212]"
                  >
                    Search
                  </button>
                </form>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-[#737873]">
                  <span>Popular:</span>
                  {POPULAR.map(term => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => searchFor(term)}
                      className="font-medium text-[#333733] transition-colors hover:text-[#4d7c0f]"
                    >
                      {term}
                    </button>
                  ))}
                </div>

                <div className="mt-8 hidden flex-wrap gap-3 lg:flex">
                  <button
                    type="button"
                    onClick={goFindWork}
                    className="rounded-xl bg-[#4d7c0f] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3f6212]"
                  >
                    Find Work
                  </button>
                  <button
                    type="button"
                    onClick={goHire}
                    className="rounded-xl bg-[#4d7c0f] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3f6212]"
                  >
                    Hire Someone
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl shadow-sm">
                <img
                  src="/hero-team.webp"
                  alt="Skilled local workers"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="mt-6 flex flex-wrap gap-3 lg:hidden">
                <button
                  type="button"
                  onClick={goFindWork}
                  className="rounded-xl bg-[#4d7c0f] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3f6212]"
                >
                  Find Work
                </button>
                <button
                  type="button"
                  onClick={goHire}
                  className="rounded-xl bg-[#4d7c0f] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3f6212]"
                >
                  Hire Someone
                </button>
              </div>
            </div>
          </div>

          <aside className="mx-auto max-w-7xl px-5 pb-12 sm:px-8">
            <div className="mb-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4d7c0f]">
                Choose your path
              </p>
              <p className="mt-1 text-[13px] text-[#737873]">
                Two ways to hire. Pick the one that fits the job.
              </p>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <button
                type="button"
                onClick={goHire}
                className="group flex flex-col items-start rounded-xl border border-[#e7e9e4] border-t-2 border-t-[#4d7c0f] bg-white p-6 text-left shadow-sm transition-colors hover:bg-[#f7f8f5]"
              >
                <span className="flex w-full items-start justify-between gap-3">
                  <span>
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9a9e98]">
                      Hiring
                    </span>
                    <span className="mt-1 block text-xl font-semibold tracking-[-0.02em] text-[#171917]">
                      For regular roles
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#f7f8f5] px-2.5 py-1 text-[10px] font-semibold text-[#737873]">
                    Full hiring
                  </span>
                </span>
                <span className="mt-2.5 text-[13px] leading-6 text-[#737873]">
                  Post a role, review applicants, send an offer, and manage the hire in one dashboard.
                </span>
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {['Post a role', 'Review applicants', 'One dashboard'].map(item => (
                    <span
                      key={item}
                      className="rounded-md border border-[#e7e9e4] bg-[#f7f8f5] px-2 py-1 text-[11px] font-medium text-[#737873]"
                    >
                      {item}
                    </span>
                  ))}
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4d7c0f]">
                  Start hiring
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>

              <button
                id="quickhire"
                type="button"
                onClick={() => nav('/quick-hire')}
                className="group flex scroll-mt-24 flex-col items-start rounded-xl border border-[#d9f99d] border-t-2 border-t-[#4d7c0f] bg-[#f7fee7] p-6 text-left shadow-sm transition-colors hover:bg-white"
              >
                <span className="flex w-full items-start justify-between gap-3">
                  <span>
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4d7c0f]">
                      QuickHire
                    </span>
                    <span className="mt-1 block text-xl font-semibold tracking-[-0.02em] text-[#171917]">
                      For one-off jobs
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#4d7c0f]">
                    No account
                  </span>
                </span>
                <span className="mt-2.5 text-[13px] leading-6 text-[#333733]">
                  Post a shift in minutes. No sign-up, no long setup.
                </span>
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {['One-off shift', 'Casual', 'Part-time'].map(item => (
                    <span
                      key={item}
                      className="rounded-md border border-[#d9f99d] bg-white px-2 py-1 text-[11px] font-medium text-[#4d7c0f]"
                    >
                      {item}
                    </span>
                  ))}
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4d7c0f]">
                  Post a quick job
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
            </div>
          </aside>
        </section>

        {/* Live roles: real jobs from the public board. */}
        <section className="mx-auto my-4 w-[calc(100%-2rem)] max-w-7xl rounded-xl border border-line bg-surface sm:w-[calc(100%-4rem)]">
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">Open now</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">
                  Local roles, ready to start.
                </h2>
              </div>
              <Link
                to="/find-work"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline"
              >
                View all jobs
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </div>

            {jobsLoading ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="h-52 animate-pulse rounded-xl border border-line bg-white" />
                ))}
              </div>
            ) : featuredJobs.length === 0 ? (
              <div className="mt-6 rounded-xl border border-line bg-white p-8 text-center">
                <p className="text-sm font-semibold text-ink">No roles are open right now</p>
                <p className="mx-auto mt-1 max-w-sm text-[13px] leading-6 text-ink-muted">
                  Check back soon, or post the first role and let local workers apply.
                </p>
                <button type="button" onClick={goHire} className="neu-primary mt-5">
                  Post a job
                </button>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredJobs.slice(0, 6).map(job => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* How it works: short, scannable, and close to the paths above. */}
        <section
          id="how-it-works"
          className="mx-auto my-4 w-[calc(100%-2rem)] max-w-7xl rounded-xl border border-line bg-surface sm:w-[calc(100%-4rem)]"
        >
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">How it works</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">
                  From open role to first day.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-ink-muted">
                Three steps. No paperwork maze.
              </p>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {STEPS.map(([number, title, text]) => (
                <div key={number} className="border-t border-line pt-4">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-ink">
                    {number}
                  </span>
                  <h3 className="mt-3 text-[15px] font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-[13px] leading-6 text-ink-muted">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust: claims the product already supports. */}
        <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="grid gap-6 sm:grid-cols-3">
            {TRUST.map(([title, text]) => (
              <div key={title} className="border-l-2 border-accent pl-4">
                <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
                <p className="mt-1 text-[12px] leading-5 text-ink-muted">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {authOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#111315]/35 p-4 py-8 sm:py-14"
          onClick={() => setAuthOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            className="neu relative w-full max-w-md p-6 sm:p-7"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center gap-2">
              <div className="flex flex-1 rounded-lg border border-line bg-surface p-1">
                {[
                  ['login', 'Log in'],
                  ['signup', 'Sign up']
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => switchMode(value)}
                    className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                      mode === value ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAuthOpen(false)}
                aria-label="Close"
                className="neu-btn inline-flex h-10 w-10 shrink-0 items-center justify-center p-0"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <h2 id="auth-title" className="text-xl font-semibold tracking-tight text-ink">
              {mode === 'signup' ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {mode === 'signup'
                ? role === 'employer'
                  ? 'Post roles and keep every applicant in one pipeline.'
                  : 'Build one profile, then apply to any open role in a tap.'
                : 'Log in to pick up where you left off.'}
            </p>

            {mode === 'signup' && (
              <div className="mt-5 flex rounded-lg border border-line bg-surface p-1">
                {[
                  ['employer', 'I’m hiring'],
                  ['seeker', 'Looking for work']
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setRole(value)
                      setError('')
                    }}
                    className={`flex-1 rounded-md px-2 py-2 text-[13px] font-medium transition-colors duration-150 ${
                      role === value ? 'bg-tone-brand text-brand shadow-sm' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4">
              {mode === 'signup' && role === 'employer' && (
                <div>
                  <label htmlFor="auth-business-name" className="mb-2 block text-sm font-medium text-ink-soft">
                    Business name
                  </label>
                  <input
                    id="auth-business-name"
                    className="field"
                    value={form.business_name}
                    onChange={e => setForm({ ...form, business_name: e.target.value })}
                    placeholder="e.g. Ama's Chop Bar"
                    autoComplete="organization"
                    required
                  />
                </div>
              )}

              {mode === 'signup' && role === 'seeker' && (
                <>
                  <div>
                    <label htmlFor="auth-full-name" className="mb-2 block text-sm font-medium text-ink-soft">
                      Full name
                    </label>
                    <input
                      id="auth-full-name"
                      className="field"
                      value={form.full_name}
                      onChange={e => setForm({ ...form, full_name: e.target.value })}
                      placeholder="e.g. Kwame Antwi"
                      autoComplete="name"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-phone" className="mb-2 block text-sm font-medium text-ink-soft">
                      Phone number
                    </label>
                    <input
                      id="auth-phone"
                      className="field"
                      value={form.phone}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                      placeholder="e.g. 024 511 9082"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-skills" className="mb-2 block text-sm font-medium text-ink-soft">
                      Skills <span className="font-normal text-ink-faint">optional</span>
                    </label>
                    <input
                      id="auth-skills"
                      className="field"
                      value={form.skills}
                      onChange={e => setForm({ ...form, skills: e.target.value })}
                      placeholder="e.g. Carpenter, Plumbing"
                      autoComplete="off"
                    />
                    <p className="mt-1 text-[11px] text-ink-faint">
                      Comma separated. You can add more later on your profile.
                    </p>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-2 block text-sm font-medium text-ink-soft">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="field"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
              <div>
                <label htmlFor="auth-password" className="mb-2 block text-sm font-medium text-ink-soft">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  className="field"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                />
                {mode === 'login' && (
                  <p className="mt-2 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthOpen(false)
                        nav('/reset-password')
                      }}
                      className="text-[12px] font-medium text-brand hover:underline"
                    >
                      Forgot your password?
                    </button>
                  </p>
                )}
              </div>

              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-danger">{error}</p>}

              <button type="submit" disabled={loading} className="neu-primary neu-primary-lg w-full">
                {loading
                  ? 'Please wait…'
                  : mode === 'signup'
                    ? role === 'employer'
                      ? 'Create business account'
                      : 'Create job seeker account'
                    : 'Log in'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-ink-muted">
              {mode === 'signup' ? (
                <>
                  Already have an account?{' '}
                  <button type="button" onClick={() => switchMode('login')} className="font-semibold text-brand hover:underline">
                    Log in
                  </button>
                </>
              ) : (
                <>
                  New here?{' '}
                  <button type="button" onClick={() => switchMode('signup')} className="font-semibold text-brand hover:underline">
                    Create an account
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      )}

      <footer className="border-t-2 border-[#2a4231] bg-[#0d1f12]">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Brand size="md" tone="light" />
              <p className="mt-3 max-w-xs text-[12px] leading-5 text-[#b7c7b4]">
                Local people. Quick hires.
              </p>
              <div className="mt-2 h-px w-16 bg-[#2a4231]" />
            </div>

            <div className="hidden sm:block">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8fa88b]">For workers</h2>
              <div className="mt-3 flex flex-col items-start gap-2 text-[12px] text-[#c9d6c6]">
                <button type="button" onClick={goFindWork} className="hover:text-accent">
                  Find work
                </button>
                <Link to="/workers" className="hover:text-accent">
                  Browse workers
                </Link>
                {me && (
                  <Link to="/profile" className="hover:text-accent">
                    My profile
                  </Link>
                )}
              </div>
            </div>

            <div className="hidden sm:block">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8fa88b]">For businesses</h2>
              <div className="mt-3 flex flex-col items-start gap-2 text-[12px] text-[#c9d6c6]">
                <button type="button" onClick={goHire} className="hover:text-accent">
                  Post a job
                </button>
                <Link to="/quick-hire" className="hover:text-accent">
                  QuickHire
                </Link>
                <Link to="/workers" className="hover:text-accent">
                  Find workers
                </Link>
              </div>
            </div>

            <div className="hidden sm:block">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8fa88b]">Company</h2>
              <div className="mt-3 flex flex-col items-start gap-2 text-[12px] text-[#c9d6c6]">
                <a href="#how-it-works" className="hover:text-accent">
                  How it works
                </a>
                <Link to="/support" className="hover:text-accent">
                  Help and support
                </Link>
                <Link to="/support" className="hover:text-accent">
                  Safety
                </Link>
              </div>
            </div>
          </div>

          <div className="sm:hidden mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12px] text-[#c9d6c6]">
            <a href="#how-it-works" className="hover:text-accent">How it works</a>
            <Link to="/support" className="hover:text-accent">Help and support</Link>
            <button type="button" onClick={goFindWork} className="hover:text-accent">Find work</button>
            <Link to="/workers" className="hover:text-accent">Browse workers</Link>
{me && <Link to="/profile" className="hover:text-accent">My profile</Link>}
            <button type="button" onClick={goHire} className="hover:text-accent">Post a job</button>
            <Link to="/quick-hire" className="hover:text-accent">QuickHire</Link>
            <Link to="/support" className="hover:text-accent">Safety</Link>
          </div>

          <div className="mt-6 flex flex-row items-center justify-between gap-2 border-t border-[#2a4231] pt-4 text-[11px] text-[#9fb29c] sm:mt-10 sm:pt-5">
            <span>© {new Date().getFullYear()} QuickHire.</span>
            <span>Built for local work.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
