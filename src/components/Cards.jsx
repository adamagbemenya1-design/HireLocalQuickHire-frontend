import { Link } from 'react-router-dom'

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

/* Five stars with the earned ones filled. Read-only: a rating is only ever
   written by the review form after completed work. */
export function Stars({ value = 0, size = 'text-[13px]' }) {
  const rounded = Math.round(value)
  return (
    <span className={`inline-flex items-center gap-0.5 ${size}`} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map(n => (
        <span key={n} className={n <= rounded ? 'text-warn' : 'text-line'} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  )
}

/* A role is a quick hire when it is a casual or one-off shift, or when it
   names the day it starts. That is the promise the board is built around, so
   the card says it plainly instead of leaving it to be inferred. */
export function isQuickHire(job) {
  const casual = ['Casual', 'One-off shift', 'Part-time'].includes(job.job_type)
  return casual || Boolean(job.start_date)
}

export function JobCard({ job, action }) {
  const meta = [job.location, job.pay].filter(Boolean)
  const shift = [job.start_date, job.shift].filter(Boolean).join(' · ')
  const quick = isQuickHire(job)

  return (
    <article className="glass-plate flex h-full flex-col rounded-xl p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="neu-inset inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-semibold text-ink-soft">
          {initials(job.business_name)}
        </span>
        {quick ? (
          <span className="quick-badge">Quick hire</span>
        ) : (
          <span className="neu-inset inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold text-brand">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Open
          </span>
        )}
      </div>

      <h3 className="mt-3.5 text-[15px] font-semibold leading-snug text-ink">{job.title}</h3>
      <p className="mt-0.5 truncate text-[12px] text-ink-muted">
        {job.business_name}
        {job.business_verified && <span className="ml-1 text-brand" title="Verified business">✓</span>}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {job.job_type && (
          <span className="neu-chip rounded-lg bg-tone-neutral px-2 py-1 text-[11px] font-medium text-ink-soft">
            {job.job_type}
          </span>
        )}
        {job.category && (
          <span className="neu-chip rounded-lg bg-tone-neutral px-2 py-1 text-[11px] font-medium text-ink-soft">
            {job.category}
          </span>
        )}
        {shift && (
          <span className="neu-chip rounded-lg bg-tone-neutral px-2 py-1 text-[11px] font-medium text-ink-soft">
            {shift}
          </span>
        )}
        {meta.map(item => (
          <span
            key={item}
            className="neu-chip rounded-lg bg-tone-neutral px-2 py-1 text-[11px] font-medium text-ink-soft"
          >
            {item}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-4">
        {action || (
          <Link to={`/jobs/${job.id}`} className="neu-btn neu-btn-sm w-full rounded-xl">
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><circle cx="10" cy="10" r="2.5" /></svg>
            View &amp; apply
          </Link>
        )}
      </div>
    </article>
  )
}

/* A job seeker who chose to be findable. Only public fields are shown: the
   phone number is never on this card, contact starts with an application. */
export function WorkerCard({ worker }) {
  const meta = [worker.area, ...(worker.availability || []).slice(0, 1)].filter(Boolean)
  /* A new account can be on the board before it is filled in. Say that
     plainly instead of leaving a card with a name and empty space. */
  const noDetails = meta.length === 0 && (worker.skills || []).length === 0

  return (
    <article className="glass-plate flex h-full flex-col items-center rounded-xl px-5 py-6 text-center">
      {worker.avatar_url ? (
        <img
          src={worker.avatar_url}
          alt={worker.name}
          loading="lazy"
          className="neu-photo h-[72px] w-[72px] rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="neu-inset flex h-[72px] w-[72px] items-center justify-center rounded-full text-[20px] font-semibold text-ink-soft"
        >
          {initials(worker.name)}
        </span>
      )}

      <h3 className="mt-3.5 text-[14px] font-semibold text-ink">{worker.name}</h3>

      <div className="mt-1 flex items-center gap-1.5">
        <Stars value={worker.rating_avg} />
        <span className="text-[11px] font-medium text-ink-muted">
          {worker.review_count > 0 ? `${worker.rating_avg} (${worker.review_count})` : 'No reviews yet'}
        </span>
      </div>

      {meta.length > 0 ? (
        <p className="mt-1 text-[11px] text-ink-muted">{meta.join(' · ')}</p>
      ) : (
        noDetails && <p className="mt-1 text-[11px] text-ink-muted">No details added yet</p>
      )}

      {(worker.skills || []).length > 0 && (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {worker.skills.slice(0, 3).map(skill => (
            <span
              key={skill}
              className="neu-chip rounded-lg bg-tone-neutral px-2 py-1 text-[11px] font-medium text-ink-soft"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto w-full pt-4">
        <Link to={`/workers/${worker.id}`} className="neu-btn neu-btn-sm w-full rounded-xl">
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><circle cx="10" cy="10" r="2.5" /></svg>
          View profile
        </Link>
      </div>
    </article>
  )
}

export function PersonCard({ person, showBusiness = true }) {
  const hiredOn = person.created_at
    ? new Date(person.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : ''

  return (
    <article className="glass-plate flex h-full flex-col items-center rounded-xl px-5 py-6 text-center">
      {/* applicants do not upload a photo, so fall back to their initials */}
      {person.photo_url ? (
        <img
          src={person.photo_url}
          alt={person.name}
          loading="lazy"
          className="neu-photo h-[72px] w-[72px] rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="neu-inset flex h-[72px] w-[72px] items-center justify-center rounded-full text-[20px] font-semibold text-ink-soft"
        >
          {initials(person.name)}
        </span>
      )}
      <h3 className="mt-3.5 text-[14px] font-semibold text-ink">{person.name}</h3>
      <p className="mt-0.5 text-[12px] font-medium text-ink-soft">{person.title}</p>
      {showBusiness && <p className="mt-0.5 text-[11px] text-ink-muted">{person.business_name}</p>}

      <span className="neu-inset mt-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold text-brand">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        {person.status === 'completed' ? 'Work completed' : 'Hired'}
        {hiredOn ? ` · ${hiredOn}` : ''}
      </span>
    </article>
  )
}
