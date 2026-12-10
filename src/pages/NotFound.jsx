import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'

/* Shown for any address that is not one of the app's pages. Before this the
   router quietly sent every unknown path to the home page, so a mistyped or
   dead link looked like the front door and nobody knew the page was gone. */

export default function NotFound() {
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

      <main className="mx-auto max-w-md px-6 py-20">
        <div className="neu rounded-[2rem] p-9 text-center">
          <div className="neu-inset mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl text-ink-muted">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v4m0 4h.01" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Error 404</p>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-ink">This page does not exist</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            The link may be old, or the address may have a typo. The job board and the worker list are still
            open.
          </p>

          <div className="mt-6 flex flex-col gap-2">
            <Link to="/" className="neu-primary neu-primary-lg rounded-xl">
              Go to HireLocal
            </Link>
            <Link to="/workers" className="neu-btn rounded-xl">
              Browse workers
            </Link>
            <Link to="/support" className="text-[12px] font-semibold text-brand hover:underline">
              Get help
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
