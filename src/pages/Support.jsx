import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'

/* The support path. Every error message in the app can point here, and the
   footer links to it, so a stuck person has a real address to write to
   instead of a dead end.

   Change SUPPORT_EMAIL to the address you actually read. */

const SUPPORT_EMAIL = 'support.hirelocalquickhire@gmail.com'

export default function Support() {
  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('HireLocal support')}`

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

      <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
        <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-ink">Help and support</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Write to us and a person reads it. Include the email on your account and, when it is about a job, the
          link to the job.
        </p>

        <a
          href={mailto}
          className="neu-primary neu-primary-lg mt-6 inline-flex rounded-xl"
        >
          Email {SUPPORT_EMAIL}
        </a>

        <section className="neu mt-8 rounded-2xl p-5 sm:p-6">
          <h2 className="text-[15px] font-semibold text-ink">Common things</h2>
          <ul className="mt-3 space-y-3 text-[13px] leading-relaxed text-ink-soft">
            <li>
              <strong className="text-ink">I cannot log in.</strong> Use “Forgot your password?” in the login box.
              We send a link that works once and expires in one hour. Check the spam folder.
            </li>
            <li>
              <strong className="text-ink">I did not get the reset email.</strong> Make sure the address is the one
              on the account. Wait a minute, then try again.
            </li>
            <li>
              <strong className="text-ink">A job looks fake.</strong> Open the job page and choose “Report this
              listing”. An admin reviews every report.
            </li>
            <li>
              <strong className="text-ink">An offer has wrong terms.</strong> Answer it from “Find work”, or write
              to the business on the number in your application.
            </li>
            <li>
              <strong className="text-ink">I need my account deleted.</strong> Write to us from the email on the
              account. We remove the profile and the applications.
            </li>
          </ul>
        </section>

        <section className="neu-inset mt-4 rounded-2xl p-5 text-[13px] leading-relaxed text-ink-soft">
          <h2 className="text-[15px] font-semibold text-ink">Safety</h2>
          <p className="mt-2">
            Never send money to get a job. A real business does not ask a worker to pay before the first day. If
            someone does, report the listing and write to us.
          </p>
        </section>

        <p className="mt-6 text-center text-[12px] text-ink-muted">
          We aim to answer within two working days.
        </p>

        <p className="mt-6 text-center">
          <Link to="/" className="text-[12px] font-semibold text-brand hover:underline">
            Back to the board
          </Link>
        </p>
      </main>
    </div>
  )
}
