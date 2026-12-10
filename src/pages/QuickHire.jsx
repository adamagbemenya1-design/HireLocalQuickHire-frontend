import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { setToken } from '../lib/session.js'
import Brand from '../components/Brand.jsx'
import { WorkerCard } from '../components/Cards.jsx'

/* A guest posts a one-off job without signing up: name and phone only. The
   account created on the spot is a guest employer, so the normal dashboard
   works afterwards for reading applicants and sending offers. */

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

const QUICK_TYPES = ['One-off shift', 'Casual', 'Part-time']

const EMPTY = {
  hirer_name: '',
  hirer_phone: '',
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

export default function QuickHire() {
  const nav = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [workers, setWorkers] = useState(null)

  useEffect(() => {
    api('/public/workers')
      .then(res => setWorkers(res.workers || []))
      .catch(() => setWorkers([]))
  }, [])

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setNote('')
    setBusy(true)
    try {
      const res = await api('/jobs/quick', { method: 'POST', body: JSON.stringify(form) })
      if (res.token) setToken(res.token)
      setNote('Posted. It is live on the board now. You are signed in as a guest, so you can manage applicants from the dashboard.')
      setTimeout(() => nav('/dashboard'), 1200)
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
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 9.5L10 3l7 6.5V17a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" strokeLinejoin="round" /><path d="M8 18v-5h4v5" strokeLinejoin="round" /></svg>
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">QuickHire</p>
        <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.04em] text-ink">Fill a shift today.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
          Post a one-off, casual or part-time role without an account. Long-term roles need an employer account.
        </p>

        {/* Post a job card: collapsed shows a button, expanded shows the form */}
        <section className="neu mt-6 rounded-xl p-5 sm:p-6">
          {!expanded ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[15px] font-semibold text-ink">Post a one-off job</div>
                <p className="mt-1 text-[13px] leading-6 text-ink-muted">
                  Name, number, the job, and the day. It takes about a minute.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="neu-primary shrink-0"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M10 4v12M4 10h12" strokeLinecap="round" /></svg>
                Start a quick post
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div className="mb-1 flex items-center justify-between">
                <div className="text-sm font-semibold text-ink">Post a job</div>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="neu-btn neu-btn-xs rounded-lg"
                >
                  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" /></svg>
                  Cancel
                </button>
              </div>
              <div className="mb-1 text-sm font-semibold text-ink">About you</div>
              {/* Every field has a real label bound to it with htmlFor/id. The
                  placeholder is a hint, not a name: a screen reader used to
                  read these inputs as "edit text" with nothing else. */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="quick-name" className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Your name
                  </label>
                  <input id="quick-name" className="field rounded-xl" placeholder="e.g. Ama Owusu" value={form.hirer_name} onChange={e => set('hirer_name', e.target.value)} required />
                </div>
                <div>
                  <label htmlFor="quick-phone" className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Phone number
                  </label>
                  <input id="quick-phone" className="field rounded-xl" placeholder="e.g. 024 111 2233" value={form.hirer_phone} onChange={e => set('hirer_phone', e.target.value)} inputMode="tel" required />
                </div>
              </div>

              <div className="mt-2 mb-1 text-sm font-semibold text-ink">The job</div>
              <div>
                <label htmlFor="quick-title" className="mb-1 block text-[11px] font-medium text-ink-muted">
                  Job title
                </label>
                <input id="quick-title" className="field rounded-xl" placeholder="e.g. Fix a leaking tap" value={form.title} onChange={e => set('title', e.target.value)} required />
              </div>
              <div>
                <label htmlFor="quick-category" className="mb-1 block text-[11px] font-medium text-ink-muted">
                  Category
                </label>
                <select id="quick-category" className="field rounded-xl" value={form.category} onChange={e => set('category', e.target.value)}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="quick-location" className="mb-1 block text-[11px] font-medium text-ink-muted">
                  Location
                </label>
                <input id="quick-location" className="field rounded-xl" placeholder="e.g. Osu, Accra" value={form.location} onChange={e => set('location', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="quick-type" className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Job type
                  </label>
                  <select id="quick-type" className="field rounded-xl" value={form.job_type} onChange={e => set('job_type', e.target.value)}>
                    {QUICK_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="quick-pay" className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Pay
                  </label>
                  <input id="quick-pay" className="field rounded-xl" placeholder="e.g. GHS 200 for the job" value={form.pay} onChange={e => set('pay', e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="quick-day" className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Day
                  </label>
                  <input id="quick-day" className="field rounded-xl" placeholder="e.g. Saturday" value={form.start_date} onChange={e => set('start_date', e.target.value)} />
                </div>
                <div>
                  <label htmlFor="quick-shift" className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Shift
                  </label>
                  <input id="quick-shift" className="field rounded-xl" placeholder="e.g. 9am – 4pm" value={form.shift} onChange={e => set('shift', e.target.value)} />
                </div>
              </div>
              <div>
                <label htmlFor="quick-headcount" className="mb-1 block text-[11px] font-medium text-ink-muted">
                  People needed
                </label>
                <input id="quick-headcount" type="number" min="1" max="100" className="field rounded-xl" value={form.headcount} onChange={e => set('headcount', Number(e.target.value) || 1)} />
              </div>
              <div>
                <label htmlFor="quick-description" className="mb-1 block text-[11px] font-medium text-ink-muted">
                  What the job involves
                </label>
                <textarea id="quick-description" className="field rounded-xl" rows="3" placeholder="e.g. Bring tools, the tap is in the kitchen." value={form.description} onChange={e => set('description', e.target.value)} />
              </div>

              {error && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{error}</p>}
              {note && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-brand">{note}</p>}

              <button type="submit" disabled={busy} className="neu-primary w-full rounded-xl">
                {busy ? 'Posting…' : 'Post quick job'}
              </button>
              <p className="text-center text-[11px] text-ink-faint">
                Hiring for a full-time or contract role?{' '}
                <Link to="/" className="font-semibold text-brand hover:underline">Sign up first</Link>.
              </p>
            </form>
          )
        }
        </section>

        {/* Handy workers */}
        <section className="mt-8">
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">People available now</h2>
          <p className="mt-1 text-sm text-ink-muted">Local workers who can get the job done.</p>
          {workers === null ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map(i => (
                <div key={i} className="neu-sm h-56 animate-pulse rounded-xl" />
              ))}
            </div>
          ) : workers.length === 0 ? (
            <div className="neu-inset mt-4 rounded-xl p-8 text-center">
              <div className="text-sm font-semibold text-ink">No worker profiles yet</div>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {workers.slice(0, 6).map(worker => (
                <WorkerCard key={worker.id} worker={worker} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
