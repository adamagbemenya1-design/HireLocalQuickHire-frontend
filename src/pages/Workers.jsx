import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { WorkerCard } from '../components/Cards.jsx'

/* "I need a worker": the employer's side of the board. Public, because a
   business should be able to see who is available before signing up. */

/* One word each, because "find a worker" matches these against the free-text
   skills a person typed on their profile. The trades lead: a carpenter, mason
   or electrician is as likely to be searched for as a waiter. */
const SUGGESTED_SKILLS = [
  'Carpenter',
  'Electrician',
  'Plumber',
  'Cleaner',
  'Cook',
  'Waiter',
  'Mason',
  'Painter',
  'Mechanic',
  'Welder',
  'Tiler',
  'Tailor',
  'Barber',
  'Driver',
  'Security',
  'Cashier',
  'Loader',
  'Event staff'
]

import Brand from '../components/Brand.jsx'

export default function Workers() {
  const [workers, setWorkers] = useState(null)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ skill: '', area: '', q: '' })
  const [applied, setApplied] = useState({ skill: '', area: '', q: '' })
  /* thirty profiles at a time, with a way to ask for the next thirty */
  const [paging, setPaging] = useState({ page: 1, total: 0, has_more: false })
  const [more, setMore] = useState(false)

  useEffect(() => {
    let cancelled = false
    setWorkers(null)
    const params = new URLSearchParams()
    Object.entries(applied).forEach(([key, value]) => {
      if (value.trim()) params.set(key, value.trim())
    })
    const query = params.toString()

    api(`/public/workers${query ? `?${query}` : ''}`)
      .then(res => {
        if (cancelled) return
        setWorkers(res.workers)
        setPaging({ page: res.page || 1, total: res.total || res.workers.length, has_more: Boolean(res.has_more) })
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.message)
          setWorkers([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [applied])

  function search(e) {
    e.preventDefault()
    setError('')
    setApplied(filters)
  }

  async function loadMore() {
    if (!paging.has_more) return
    setMore(true)
    setError('')
    try {
      const params = new URLSearchParams()
      Object.entries(applied).forEach(([key, value]) => {
        if (value.trim()) params.set(key, value.trim())
      })
      params.set('page', String(paging.page + 1))

      const res = await api(`/public/workers?${params.toString()}`)
      setWorkers(prev => [...(prev || []), ...res.workers])
      setPaging({ page: res.page, total: res.total, has_more: res.has_more })
    } catch (err) {
      setError(err.message)
    } finally {
      setMore(false)
    }
  }

  function clearAll() {
    setFilters({ skill: '', area: '', q: '' })
    setApplied({ skill: '', area: '', q: '' })
    setError('')
  }

  const filtered = Boolean(applied.skill || applied.area || applied.q)

  return (
    <div className="min-h-screen">
      <header className="glass-bar sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Brand size="md" />
          <div className="flex items-center gap-2">
            <Link to="/" className="neu-btn neu-btn-sm rounded-xl">
              Find work
            </Link>
            <Link to="/dashboard" className="neu-primary rounded-xl">
              Post a job
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="rise">
          <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-ink">Find a worker</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            People near you who are available for short shifts and regular work. Their phone number stays private —
            post a job and they apply in one tap.
          </p>
        </div>

        <form onSubmit={search} className="neu mt-6 rounded-2xl p-4 sm:p-5">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <label htmlFor="worker-skill" className="sr-only">
              Skill
            </label>
            <input
              id="worker-skill"
              className="field rounded-xl"
              placeholder="Skill, e.g. carpenter"
              value={filters.skill}
              onChange={e => setFilters({ ...filters, skill: e.target.value })}
            />
            <label htmlFor="worker-area" className="sr-only">
              Area
            </label>
            <input
              id="worker-area"
              className="field rounded-xl"
              placeholder="Area, e.g. Osu"
              value={filters.area}
              onChange={e => setFilters({ ...filters, area: e.target.value })}
            />
            <label htmlFor="worker-keyword" className="sr-only">
              Name or keyword
            </label>
            <input
              id="worker-keyword"
              className="field rounded-xl"
              placeholder="Name or keyword"
              value={filters.q}
              onChange={e => setFilters({ ...filters, q: e.target.value })}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="submit" className="neu-primary rounded-xl">
              Search
            </button>
            {filtered && (
              <button type="button" onClick={clearAll} className="neu-btn rounded-xl">
                Clear
              </button>
            )}
            <div className="ml-auto hidden flex-wrap gap-1.5 sm:flex">
              {SUGGESTED_SKILLS.slice(0, 6).map(skill => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => {
                    const next = { ...filters, skill }
                    setFilters(next)
                    setApplied(next)
                  }}
                  className="neu-chip rounded-lg px-2 py-1 text-[11px] font-medium text-ink-soft"
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>
        </form>

        {error && <p className="neu-inset mt-4 rounded-xl px-4 py-3 text-sm font-medium text-danger">{error}</p>}

        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between px-1">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              {filtered ? 'Matching workers' : 'Available now'}
            </h2>
            {workers && (
              <span className="text-[11px] font-semibold text-ink-faint">
                {paging.total || workers.length}
              </span>
            )}
          </div>

          {workers === null ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map(i => (
                <div key={i} className="neu-sm h-56 animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : workers.length === 0 ? (
            <div className="neu-inset rounded-2xl p-8 text-center">
              <div className="text-sm font-semibold text-ink">
                {filtered ? 'No worker matches that yet' : 'No profiles yet'}
              </div>
              <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-ink-muted">
                {filtered
                  ? 'Try a shorter search, or post the job and let people apply to it.'
                  : 'Workers appear here once they add skills and an area to their profile.'}
              </p>
              <Link to="/dashboard" className="neu-btn neu-btn-sm mt-5 rounded-xl">
                Post a job instead
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {workers.map(worker => (
                <WorkerCard key={worker.id} worker={worker} />
              ))}
            </div>
          )}

          {paging.has_more && (
            <div className="mt-4 text-center">
              <button type="button" onClick={loadMore} disabled={more} className="neu-btn rounded-xl">
                {more ? 'Loading…' : 'Show more workers'}
              </button>
            </div>
          )}
        </section>

        <section className="neu-inset mt-10 rounded-2xl p-6">
          <h2 className="text-[15px] font-semibold text-ink">How hiring works here</h2>
          <ol className="mt-3 space-y-2 text-[13px] leading-relaxed text-ink-soft">
            <li>1. Post the role with the day, the shift and the pay — it goes live immediately.</li>
            <li>2. Share the one apply link, or wait for people from this page to find it.</li>
            <li>3. Shortlist, then send an offer with the terms. They accept or decline.</li>
            <li>4. Confirm the hire, and rate each other once the work is done.</li>
          </ol>
        </section>
      </main>
    </div>
  )
}
