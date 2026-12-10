import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Stars } from '../components/Cards.jsx'

/* One worker's public profile: what they can do, where, and what employers
   said after working with them. No phone number or email here. */

import Brand from '../components/Brand.jsx'

export default function WorkerProfile() {
  const { id } = useParams()
  const [worker, setWorker] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    api(`/public/workers/${id}`)
      .then(res => {
        if (cancelled) return
        setWorker(res.worker)
        setReviews(res.reviews || [])
      })
      .catch(err => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <div className="min-h-screen">
      <header className="glass-bar sticky top-0 z-20">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Brand size="md" />
          <Link to="/workers" className="neu-btn neu-btn-sm rounded-xl">
            All workers
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
        {loading ? (
          <div className="neu-sm h-64 animate-pulse rounded-[1.5rem]" />
        ) : error || !worker ? (
          <div className="neu rounded-[1.5rem] p-8 text-center">
            <h1 className="text-lg font-bold text-ink">This profile isn’t available</h1>
            <p className="mt-2 text-sm text-ink-muted">{error || 'That worker may have removed their profile.'}</p>
            <Link to="/workers" className="neu-btn mt-6 rounded-xl">
              Browse available workers
            </Link>
          </div>
        ) : (
          <>
            <section className="neu rise rounded-[1.5rem] p-6 sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                {worker.avatar_url ? (
                  <img
                    src={worker.avatar_url}
                    alt={worker.name}
                    className="neu-photo h-20 w-20 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="neu-inset flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-ink-soft"
                  >
                    {worker.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map(w => w[0].toUpperCase())
                      .join('')}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-ink">{worker.name}</h1>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Stars value={worker.rating_avg} />
                    <span className="text-[12px] font-medium text-ink-muted">
                      {worker.review_count > 0
                        ? `${worker.rating_avg} from ${worker.review_count} review${worker.review_count === 1 ? '' : 's'}`
                        : 'No reviews yet'}
                    </span>
                  </div>
                  {worker.area && (
                    <p className="mt-2 text-[13px] text-ink-soft">
                      <span className="font-semibold text-ink-soft">Area:</span> {worker.area}
                    </p>
                  )}
                </div>
              </div>

              {worker.bio && (
                <p className="mt-5 whitespace-pre-line text-[14px] leading-relaxed text-ink-soft">{worker.bio}</p>
              )}

              {(worker.skills || []).length > 0 && (
                <div className="mt-5">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Skills</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {worker.skills.map(skill => (
                      <span
                        key={skill}
                        className="neu-chip rounded-lg bg-tone-neutral px-2.5 py-1 text-[12px] font-medium text-ink-soft"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(worker.availability || []).length > 0 && (
                <div className="mt-4">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                    Available
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {worker.availability.map(slot => (
                      <span
                        key={slot}
                        className="neu-inset rounded-lg px-2.5 py-1 text-[12px] font-medium text-brand"
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {!worker.bio &&
                !worker.area &&
                (worker.skills || []).length === 0 &&
                (worker.availability || []).length === 0 && (
                  <p className="mt-5 text-[14px] leading-relaxed text-ink-soft">
                    This person has not added details to their profile yet. Post the job you need and everyone on the
                    board can apply.
                  </p>
                )}
            </section>

            <section className="mt-5 neu-inset rounded-[1.5rem] p-6">
              <h2 className="text-[15px] font-semibold text-ink">How to hire {worker.name.split(' ')[0]}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                Contact goes through the board: post the role, and the people who want it apply. Phone numbers stay
                private until they choose to share one.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/dashboard" className="neu-primary rounded-xl">
                  Post a job
                </Link>
                <Link to="/" className="neu-btn rounded-xl">
                  See open roles
                </Link>
              </div>
            </section>

            <section className="mt-8">
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                  Reviews from employers
                </h2>
                <span className="text-[11px] font-semibold text-ink-faint">{reviews.length}</span>
              </div>

              {reviews.length === 0 ? (
                <div className="neu-inset rounded-2xl p-6 text-center text-[13px] text-ink-muted">
                  No reviews yet — they appear after a completed job.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {reviews.map(review => (
                    <li key={review.id} className="neu-sm rounded-2xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Stars value={review.rating} />
                          <span className="text-[12px] font-semibold text-ink">{review.author_name}</span>
                        </div>
                        <span className="text-[11px] text-ink-faint">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{review.comment}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
