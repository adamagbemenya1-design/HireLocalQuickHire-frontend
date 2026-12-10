import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import { isEmployer, isSeeker } from '../lib/roles'
import { getToken } from '../lib/session.js'
import { isQuickHire } from '../components/Cards.jsx'

import Brand from '../components/Brand.jsx'

export default function JobPage() {
  const { id } = useParams()
  const [job, setJob] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)

  const [form, setForm] = useState({
    name: '',
    phone: '',
    location: localStorage.getItem('hl_location') || '',
    experience: '',
    message: ''
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(null)
  const [me, setMe] = useState(null)
  const employer = isEmployer(me)

  /* reporting a listing needs an account: it is the cheapest spam filter */
  const [reportOpen, setReportOpen] = useState(false)
  const [reportForm, setReportForm] = useState({ reason: 'Fake job', details: '' })
  const [reportError, setReportError] = useState('')
  const [reportDone, setReportDone] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api(`/jobs/${id}`)
      .then(res => {
        if (!cancelled) setJob(res.job)
      })
      .catch(err => {
        if (!cancelled) setLoadError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  /* a signed-in job seeker should not have to retype their own details */
  useEffect(() => {
    if (!getToken()) return
    let cancelled = false
    api('/auth/me')
      .then(res => {
        if (cancelled) return
        setMe(res.user)
        if (!isSeeker(res.user)) return
        setForm(f => ({
          ...f,
          name: f.name || res.user.full_name || '',
          phone: f.phone || res.user.phone || '',
          location: f.location || res.user.location || '',
          experience: f.experience || ''
        }))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  async function submit(e) {
    e.preventDefault()
    if (employer) {
      setError('Employer accounts cannot apply to roles — manage your applicants from the dashboard.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const res = await api(`/jobs/${id}/applications`, {
        method: 'POST',
        body: JSON.stringify(form)
      })
      localStorage.setItem('hl_location', form.location)
      setSubmitted(res.application)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header business={null} />
        <main className="mx-auto max-w-5xl px-6 py-10">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="neu-sm h-72 animate-pulse rounded-xl" />
            <div className="neu-sm h-96 animate-pulse rounded-xl" />
          </div>
        </main>
      </div>
    )
  }

  if (loadError || !job) {
    return (
      <div className="min-h-screen">
        <Header business={null} />
        <main className="mx-auto max-w-md px-6 py-20">
          <div className="neu rounded-xl p-9 text-center">
            <div className="neu-inset mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl text-ink-muted">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v4m0 4h.01" strokeLinecap="round" />
              </svg>
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-ink">This job isn’t available</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {loadError || 'The role may have been removed, or the link is incomplete.'}
            </p>
            <Link to="/" className="neu-btn mt-6 rounded-xl">
              Go to HireLocal
            </Link>
          </div>
        </main>
      </div>
    )
  }

  const closed = job.status !== 'open'

  return (
    <div className="min-h-screen">
      <Header business={job.business_name} />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="space-y-4">
            <section className="neu rise rounded-xl p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="neu-inset inline-flex h-12 w-12 items-center justify-center rounded-xl text-xs font-semibold text-ink-soft">
                    {initials(job.business_name)}
                  </span>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                      Hiring at
                    </div>
                    <div className="text-sm font-semibold text-ink">
                      {job.business_name}
                      {job.business_verified && (
                        <span className="ml-1 text-brand" title="Verified business">
                          ✓
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span
                  className={`neu-inset inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                    closed ? 'text-ink-muted' : 'text-brand'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${closed ? 'bg-line' : 'bg-accent'}`}
                  />
                  {closed ? 'Closed' : 'Open for applications'}
                </span>
              </div>

              <h1 className="mt-6 text-[2rem] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[2.4rem]">
                {job.title}
              </h1>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {isQuickHire(job) && <span className="quick-badge">Quick hire</span>}
                {job.location && <Meta icon="pin">{job.location}</Meta>}
                {job.job_type && <Meta icon="clock">{job.job_type}</Meta>}
                {job.pay && <Meta icon="cash">{job.pay}</Meta>}
                {job.category && <Meta icon="tag">{job.category}</Meta>}
                {(job.start_date || job.shift) && (
                  <Meta icon="clock">{[job.start_date, job.shift].filter(Boolean).join(' · ')}</Meta>
                )}
                {job.headcount > 1 && <Meta icon="people">{job.headcount} people needed</Meta>}
              </div>
            </section>

            {job.description && (
              <section className="neu-inset rounded-xl p-6">
                <h2 className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                  About the role
                </h2>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">
                  {job.description}
                </p>
              </section>
            )}

            <p className="px-1 text-xs leading-relaxed text-ink-faint">
              Your application goes directly to {job.business_name}. HireLocal does not charge candidates and does not
              share your details with anyone else.
            </p>

            {/* anyone can flag a listing; the admin queue decides what happens */}
            <div className="flex flex-wrap items-center gap-2 px-1">
              {reportDone ? (
                <span className="text-xs font-medium text-brand">{reportDone}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!me) {
                      setReportDone('Log in to report this listing.')
                      return
                    }
                    setReportError('')
                    setReportOpen(true)
                  }}
                  className="text-xs font-semibold text-ink-muted underline decoration-line hover:text-danger"
                >
                  Report this listing
                </button>
              )}
            </div>
          </div>

          <aside className="rise rise-1 lg:sticky lg:top-24">
            {closed && (
              <div className="neu-inset rounded-xl p-6">
                <div className="neu-sm flex h-12 w-12 items-center justify-center rounded-xl text-warn">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                    <path d="M12 8v5m0 4h.01" strokeLinecap="round" />
                    <path d="M10.3 4.3h3.4l6.2 10.8a2 2 0 01-1.7 3H5.8a2 2 0 01-1.7-3l6.2-10.8z" />
                  </svg>
                </div>
                <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-ink">Applications are closed</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {job.business_name} is no longer taking new applications for this role. If you already applied,
                  they’ll contact you directly.
                </p>
              </div>
            )}

            {!closed && submitted && (
              <div className="neu rounded-xl p-6">
                <div className="neu-sm flex h-12 w-12 items-center justify-center rounded-xl text-brand">
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                    <path
                      fillRule="evenodd"
                      d="M16.704 5.29a1 1 0 010 1.415l-7.2 7.2a1 1 0 01-1.415 0l-3-3a1 1 0 111.415-1.415l2.293 2.293 6.493-6.492a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-ink">Application sent</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Thanks, <strong className="font-semibold text-ink">{submitted.name}</strong>. Your details are
                  with <strong className="font-semibold text-ink">{job.business_name}</strong>. If they’d like to
                  talk, they’ll reach you on{' '}
                  <strong className="font-semibold text-ink">{submitted.phone}</strong>.
                </p>
                <Link to="/" className="neu-btn neu-btn-sm mt-5 rounded-xl">
                  Browse other roles
                </Link>
              </div>
            )}

            {!closed && !submitted && employer && (
              <div className="neu-inset rounded-xl p-6">
                <div className="neu-sm flex h-12 w-12 items-center justify-center rounded-xl text-ink-soft">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                    <path d="M4 19h16M6 19V7h12v12M10 11h4M10 15h4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-ink">You’re signed in as an employer</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Employer accounts post roles and review applicants — they don’t apply for them. Open your dashboard
                  to manage your own listings, or log in with a job seeker account to apply.
                </p>
                <Link to="/dashboard" className="neu-btn neu-btn-sm mt-5 rounded-xl">
                  Go to my dashboard
                </Link>
              </div>
            )}

            {!closed && !submitted && !employer && (
              <div className="neu rounded-xl p-6">
                <h2 className="text-[17px] font-semibold tracking-tight text-ink">Apply for this job</h2>
                <p className="mt-1 text-sm text-ink-muted">No account needed — just your name and phone number.</p>

                <form onSubmit={submit} className="mt-5 space-y-3.5">
                  <div>
                    <label htmlFor="apply-name" className="mb-2 block text-sm font-medium text-ink-soft">
                      Full name
                    </label>
                    <input
                      id="apply-name"
                      className="field rounded-xl"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Kofi Mensah"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="apply-phone" className="mb-2 block text-sm font-medium text-ink-soft">
                      Phone number
                    </label>
                    <input
                      id="apply-phone"
                      className="field rounded-xl"
                      value={form.phone}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                      placeholder="e.g. 024 111 2233"
                      inputMode="tel"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="apply-location" className="mb-2 block text-sm font-medium text-ink-soft">
                      Where do you live?
                    </label>
                    <input
                      id="apply-location"
                      className="field rounded-xl"
                      value={form.location}
                      onChange={e => setForm({ ...form, location: e.target.value })}
                      placeholder="e.g. Nima, Accra"
                      autoComplete="address-level2"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="apply-experience" className="mb-2 block text-sm font-medium text-ink-soft">
                      Experience <span className="font-normal text-ink-faint">optional</span>
                    </label>
                    <input
                      id="apply-experience"
                      className="field rounded-xl"
                      value={form.experience}
                      onChange={e => setForm({ ...form, experience: e.target.value })}
                      placeholder="e.g. 2 years in a busy kitchen"
                    />
                  </div>
                  <div>
                    <label htmlFor="apply-message" className="mb-2 block text-sm font-medium text-ink-soft">
                      Anything else? <span className="font-normal text-ink-faint">optional</span>
                    </label>
                    <textarea
                      id="apply-message"
                      className="field rounded-xl"
                      rows="3"
                      value={form.message}
                      onChange={e => setForm({ ...form, message: e.target.value })}
                      placeholder="e.g. I can start immediately and work weekends."
                    />
                  </div>

                  {error && (
                    <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{error}</p>
                  )}

                  <button type="submit" disabled={submitting} className="neu-primary w-full rounded-xl">
                    {submitting ? 'Sending…' : 'Send application'}
                  </button>
                  <p className="text-center text-[11px] text-ink-faint">Takes less than a minute.</p>
                </form>
              </div>
            )}
          </aside>
        </div>
      </main>
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/30 p-4 py-10 "
          onClick={() => setReportOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Report this listing"
            className="neu relative w-full max-w-sm rounded-xl p-6"
            onClick={e => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold tracking-tight text-ink">Report this listing</h2>
            <p className="mt-1 text-sm text-ink-muted">An admin reviews every report.</p>

            <form
              onSubmit={async e => {
                e.preventDefault()
                setReportError('')
                try {
                  await api('/reports', {
                    method: 'POST',
                    body: JSON.stringify({
                      target_type: 'job',
                      target_id: job.id,
                      reason: reportForm.reason,
                      details: reportForm.details
                    })
                  })
                  setReportOpen(false)
                  setReportDone('Report sent. Thank you.')
                } catch (err) {
                  setReportError(err.message)
                }
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label htmlFor="report-reason" className="mb-2 block text-sm font-medium text-ink-soft">
                  What is wrong?
                </label>
                <select
                  id="report-reason"
                  className="field rounded-xl"
                  value={reportForm.reason}
                  onChange={e => setReportForm({ ...reportForm, reason: e.target.value })}
                >
                  {['Fake job', 'Scam or fraud', 'Asking for money', 'Offensive content', 'Harassment', 'Something else'].map(
                    reason => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="report-details" className="mb-2 block text-sm font-medium text-ink-soft">
                  Details <span className="font-normal text-ink-faint">optional</span>
                </label>
                <textarea
                  id="report-details"
                  className="field rounded-xl"
                  rows="3"
                  maxLength="1000"
                  value={reportForm.details}
                  onChange={e => setReportForm({ ...reportForm, details: e.target.value })}
                  placeholder="Anything the admin should know"
                />
              </div>
              {reportError && (
                <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{reportError}</p>
              )}
              <button type="submit" className="neu-primary w-full rounded-xl">
                Send report
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="neu-btn w-full rounded-xl"
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function Header({ business }) {
  return (
    <header className="glass-bar sticky top-0 z-20">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Brand size="md" />
        {business && <span className="hidden text-sm font-medium text-ink-muted sm:block">{business}</span>}
      </div>
    </header>
  )
}

function Meta({ children, icon }) {
  return (
    <span className="neu-sm inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-soft">
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-ink-muted" fill="none" stroke="currentColor" strokeWidth="1.7">
        {icon === 'pin' && (
          <>
            <path d="M10 17s5-4.2 5-8a5 5 0 10-10 0c0 3.8 5 8 5 8z" strokeLinejoin="round" />
            <circle cx="10" cy="9" r="1.8" />
          </>
        )}
        {icon === 'clock' && (
          <>
            <circle cx="10" cy="10" r="7" />
            <path d="M10 6.5V10l2.5 1.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {icon === 'cash' && (
          <>
            <rect x="2.5" y="5.5" width="15" height="9" rx="2" />
            <circle cx="10" cy="10" r="1.7" />
          </>
        )}
        {icon === 'tag' && (
          <>
            <path d="M3 10.2V4.5a1.5 1.5 0 011.5-1.5h5.7a1.5 1.5 0 011.06.44l5.3 5.3a1.5 1.5 0 010 2.12l-5.7 5.7a1.5 1.5 0 01-2.12 0l-5.3-5.3A1.5 1.5 0 013 10.2z" strokeLinejoin="round" />
            <circle cx="7" cy="7" r="1.1" />
          </>
        )}
        {icon === 'people' && (
          <>
            <circle cx="7.5" cy="8" r="2.4" />
            <path d="M3 16c0-2.2 2-3.6 4.5-3.6S12 13.8 12 16" strokeLinecap="round" />
            <circle cx="14" cy="8.5" r="1.8" />
            <path d="M13 12.6c2 .2 3.5 1.4 3.5 3.2" strokeLinecap="round" />
          </>
        )}
      </svg>
      {children}
    </span>
  )
}

function initials(text = '') {
  return (
    text
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0].toUpperCase())
      .join('') || 'H'
  )
}
