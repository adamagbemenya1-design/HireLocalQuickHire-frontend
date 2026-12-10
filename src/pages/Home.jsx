import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../lib/api'
import Brand from '../components/Brand.jsx'
import { isSeeker, isEmployer } from '../lib/roles.js'
import { setToken, clearToken } from '../lib/session.js'

const EMPTY_FORM = { business_name: '', full_name: '', phone: '', skills: '', email: '', password: '' }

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

  /* a signed-in visitor keeps browsing the public page;
     the header just offers the way back into their account */
  useEffect(() => {
    api('/auth/me')
      .then(res => setMe(res.user))
      .catch(() => {})
  }, [])

  /* the account form lives in a dialog now: lock the page and close on Escape */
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
                /* the backend schema calls the field name, and the seeker role "jobseeker" */
                name: role === 'employer' ? form.business_name : form.full_name,
                email: form.email,
                password: form.password,
                /* the seeker's number is saved on the account so one-tap
                   applications can reach them without asking again */
                phone: role === 'seeker' ? form.phone : undefined,
                /* skills are optional at signup; a comma list keeps the
                   dialog short and makes the worker findable right away */
                skills: role === 'seeker' ? form.skills : undefined,
                role: role === 'seeker' ? 'jobseeker' : role
              })
            })
          : await api('/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email: form.email, password: form.password })
            })
      /* keep the token so a refresh still knows who you are */
      if (res.token) setToken(res.token)
      /* stay on this page after signing in so both roles can keep browsing */
      setMe(res.user)
      setAuthOpen(false)
      setForm(EMPTY_FORM)
      /* A new worker goes to their board, where a prompt asks for the area,
         the skills and the photo that make the profile useful. Signing in
         again keeps the person on this page so they can browse. */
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

  /* an admin goes straight to the console rather than being bounced through
     the employer dashboard, which would redirect them a moment later */
  const accountPath = me && (isSeeker(me) ? '/find-work' : me.role === 'admin' ? '/admin' : '/dashboard')
  const accountLabel = me && (isSeeker(me) ? 'Find work' : me.role === 'admin' ? 'Admin console' : 'My dashboard')
  /* an employer is here to manage their own roles, so the job board steps aside */
  const hideWork = isEmployer(me)

  const switchMode = next => {
    setMode(next)
    setError('')
  }

  /* "Post work": a business goes straight to its dashboard, a visitor is
     asked to open a business account, and a signed-in worker is shown the
     other side of the board instead of a form they cannot use. */
  function goHire() {
    if (!me) return openAccount('signup', 'employer')
    if (isEmployer(me)) return nav('/dashboard')
    nav('/workers')
  }

  /* "Find work" sends a signed-in seeker to their board and a visitor to
     the sign-up form, already set to the job seeker role. */
  function goFindWork() {
    if (!me) return openAccount('signup', 'seeker')
    if (isSeeker(me)) return nav('/find-work')
    document.getElementById('available-work')?.scrollIntoView({ behavior: 'smooth' })
  }

  /* menu items open the account dialog in the right state */
  function openAccount(nextMode, nextRole) {
    setMode(nextMode)
    if (nextRole) setRole(nextRole)
    setError('')
    setMenuOpen(false)
    setAuthOpen(true)
  }

  return (
    <div id="top" className="min-h-screen">
      <header className="glass-bar sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <a href="#top" aria-label="HireLocal QuickHire — top of page">
            <Brand size="md" to={null} />
          </a>

          <div className="flex items-center gap-2">
            {/* The account button sits in the header again, so signing in is
                one tap from the front page instead of a trip through the menu. */}
            {!me ? (
              <button
                type="button"
                onClick={() => openAccount('login')}
                className="neu-btn neu-btn-sm rounded-xl"
              >
                Log in
              </button>
            ) : (
              <button
                type="button"
                onClick={() => nav(accountPath)}
                className="neu-btn neu-btn-sm max-w-[44vw] truncate rounded-xl"
                title={accountLabel}
              >
                {accountLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen(v => !v)}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="neu-sm inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-soft transition-colors duration-200 hover:text-brand"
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
          <div className="mx-auto max-w-6xl px-6 pb-5">
                        <nav id="site-menu" className="neu rounded-2xl p-2">
              <div className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                HireLocal
              </div>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); openAccount('signup', 'employer') }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-brand"
              >
                Sign up as an employer
                <span className="text-[11px] font-medium text-ink-faint">Post long-term roles</span>
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); openAccount('signup', 'seeker') }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-brand"
              >
                Sign up as a job seeker
                <span className="text-[11px] font-medium text-ink-faint">Find work</span>
              </button>

              <div className="my-2 h-px bg-line opacity-40" />

              <div className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                QuickHire
              </div>
              <Link
                to="/workers"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-brand"
              >
                Find workers
                <span className="text-[11px] font-medium text-ink-faint">Browse handy workers</span>
              </Link>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); openAccount('signup', 'seeker') }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-brand"
              >
                Post as a worker
                <span className="text-[11px] font-medium text-ink-faint">Create your worker profile</span>
              </button>
              <Link
                to="/quick-hire"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-brand"
              >
                Post a job
                <span className="text-[11px] font-medium text-ink-faint">Quick hire, no account</span>
              </Link>

              {!me && (
                <>
                  <div className="my-2 h-px bg-line opacity-40" />
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); openAccount('login') }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-brand"
                  >
                    Log in
                    <span className="text-[11px] font-medium text-ink-faint">Existing account</span>
                  </button>
                </>
              )}

              {me && (
                <>
                  <div className="my-2 h-px bg-line opacity-40" />
                  <div className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5">
                    <span className="truncate text-sm font-semibold text-ink">
                      {me.full_name || me.business_name || me.email}
                    </span>
                    <span className="neu-inset shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                      {isSeeker(me) ? 'Job seeker' : me.role === 'admin' ? 'Admin' : 'Employer'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); nav(accountPath) }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-brand"
                  >
                    {accountLabel}
                    <span className="text-[11px] font-medium text-ink-faint">Your account</span>
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-danger"
                  >
                    Log out
                    <span className="text-[11px] font-medium text-ink-faint">{me.email}</span>
                  </button>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* The hero stays for everyone: it now carries the brand and the two
         ways in, so hiding it for a signed-in employer left the page looking
         half-empty. The board below is still hidden for employers, who have
         their own dashboard. */}
      <main className="mx-auto max-w-6xl px-4 pb-4 pt-4 sm:px-6 lg:pt-8">
        {/* a wide, short card: the headline on the left, the pitch on the right, the three cards in one row below */}
        <section className="neu halo rise rounded-[1.5rem] p-5 sm:rounded-[1.75rem] sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-10">
            <div>
              {/* three steps of size rather than one jump: 26px fits the
                  longest line ("Fill a shift today.") on a 320px screen, and
                  the desktop size is unchanged */}
              <h1 className="text-[clamp(1.4rem,7.2vw,1.65rem)] font-extrabold leading-[1.14] tracking-[-0.03em] text-ink sm:text-[2.6rem] sm:leading-[1.06] lg:text-[3.35rem] lg:leading-[1.04] lg:tracking-[-0.035em]">
                Post a job today.
                <br />
                Get hired quickly.
                <br />
                <span className="text-warm">Stay local.</span>
              </h1>
            </div>

            <div className="lg:pb-1">
              <p className="text-[14.5px] leading-relaxed text-ink-soft sm:text-[16px]">
                <strong className="text-ink">HireLocal</strong> connects people who need work done with people who can
                do it, same day. Employers post a role; workers apply in one tap.
              </p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft sm:text-[16px]">
                <strong className="text-ink">QuickHire</strong> is the no-signup way to post a single one-off job: a
                leaking tap, a weekend shift, a quick repair. Longer-term roles need an employer account.
              </p>

              {/* the two products, side by side */}
              <div className="mt-5 flex flex-col gap-2 sm:mt-6 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={goHire}
                  className="neu-primary neu-primary-lg w-full rounded-xl sm:w-auto"
                >
                  HireLocal
                </button>
                <button
                  type="button"
                  onClick={() => nav('/quick-hire')}
                  className="neu-btn w-full rounded-xl sm:w-auto"
                >
                  QuickHire
                </button>
              </div>
              {!hideWork && (
                <p className="mt-3 text-[12px] text-ink-muted">
                  Looking for work?{' '}
                  <button
                    type="button"
                    onClick={goFindWork}
                    className="font-semibold text-brand hover:underline"
                  >
                    Find work
                  </button>
                  .
                </p>
              )}

            </div>
          </div>

        </section>

        {/* one slim photo strip under the card, about half the height it used to take */}
        <figure className="glass-photo rise rise-1 mt-6 sm:mt-8">
          <img
            src="/hired-hero.jpg"
            alt="A carpenter measuring and cutting wood in a workshop, sawdust in the air"
            width="1400"
            height="935"
            className="h-[200px] w-full object-cover object-center sm:h-[240px] lg:h-[300px]"
          />
          <figcaption className="glass-caption">
            <span className="text-[13px] font-bold text-ink">First day on the job</span>
            <span className="text-[11px] font-medium text-ink-muted">Hired through HireLocal / QuickHire</span>
          </figcaption>
        </figure>
      </main>

      {authOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(44,32,24,0.2)] p-4 py-8 backdrop-blur-md sm:py-14"
          onClick={() => setAuthOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            className="neu relative w-full max-w-md rounded-[2rem] p-6 sm:p-7"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center gap-2">
              <div className="neu-inset flex flex-1 rounded-2xl p-1.5">
                {[
                  ['login', 'Log in'],
                  ['signup', 'Sign up']
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => switchMode(value)}
                    className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-200 ${
                      mode === value ? 'neu-sm text-ink' : 'text-ink-muted hover:text-ink'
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
                className="neu-sm inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors duration-200 hover:text-brand"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <h2 id="auth-title" className="pr-10 text-xl font-bold tracking-tight text-ink">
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
              <div className="neu-inset mt-5 flex rounded-2xl p-1.5">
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
                    className={`flex-1 rounded-xl px-2 py-2 text-[13px] font-semibold transition-colors duration-200 ${
                      role === value ? 'neu-sm text-brand' : 'text-ink-muted hover:text-ink'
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
                  <label
                    htmlFor="auth-business-name"
                    className="mb-2 block text-sm font-medium text-ink-soft"
                  >
                    Business name
                  </label>
                  <input
                    id="auth-business-name"
                    className="field rounded-xl"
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
                      className="field rounded-xl"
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
                      className="field rounded-xl"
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
                      className="field rounded-xl"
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
                  className="field rounded-xl"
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
                  className="field rounded-xl"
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
                      className="text-[12px] font-semibold text-brand hover:underline"
                    >
                      Forgot your password?
                    </button>
                  </p>
                )}
              </div>

              {error && <p className="neu-inset rounded-xl px-3 py-2 text-sm font-medium text-danger">{error}</p>}

              <button type="submit" disabled={loading} className="neu-primary neu-primary-lg w-full rounded-xl">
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
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-brand hover:underline"
                  >
                    Log in
                  </button>
                </>
              ) : (
                <>
                  New here?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-semibold text-brand hover:underline"
                  >
                    Create an account
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      )}

      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-6 text-xs font-medium text-ink-muted sm:flex-row">
          <span>HireLocal QuickHire — staff today, real people.</span>
          <span className="flex items-center gap-3">
            <span>Post · Apply · Shortlist · Hire</span>
            <Link to="/support" className="font-semibold text-brand hover:underline">
              Support
            </Link>
          </span>
        </div>
      </footer>
    </div>
  )
}

