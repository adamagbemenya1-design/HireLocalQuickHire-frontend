/* One place for the hiring pipeline, so the employer dashboard, the job
   seeker's list and the admin console can never disagree about it.

   The backend keeps these nine statuses (backend/models/application.js):
     new -> shortlisted / contacted / rejected
     any of those -> offer_sent      (the employer offers the terms)
     offer_sent   -> offer_accepted | offer_declined   (the worker answers)
     offer_accepted -> hired         (the employer confirms)
     hired        -> completed       (the work is done)
   "rejected" and "offer_declined" are the two ways a match ends early. */

export const STATUS_LABELS = {
  new: 'New',
  shortlisted: 'Shortlisted',
  contacted: 'Contacted',
  offer_sent: 'Offer sent',
  offer_accepted: 'Offer accepted',
  offer_declined: 'Offer declined',
  hired: 'Hired',
  completed: 'Completed',
  rejected: 'Rejected'
}

export const STATUS_TEXT = {
  new: 'text-info',
  shortlisted: 'text-warn',
  contacted: 'text-violet',
  offer_sent: 'text-info',
  offer_accepted: 'text-brand',
  offer_declined: 'text-ink-muted',
  hired: 'text-brand',
  completed: 'text-brand',
  rejected: 'text-ink-muted'
}

export const DOT = {
  new: 'bg-info',
  shortlisted: 'bg-warn',
  contacted: 'bg-violet',
  offer_sent: 'bg-info',
  offer_accepted: 'bg-accent',
  offer_declined: 'bg-line',
  hired: 'bg-accent',
  completed: 'bg-accent',
  rejected: 'bg-line'
}

/* The moves an employer may make by hand. The offer, the confirmation and
   the completion have their own endpoints because they need terms or
   consent, so they are buttons rather than pipeline chips. */
export const EMPLOYER_SETTABLE = ['new', 'shortlisted', 'contacted', 'rejected']

/* What the sidebar shows as the normal happy path. */
export const PIPELINE = ['new', 'shortlisted', 'contacted', 'hired', 'completed']

export function label(status) {
  return STATUS_LABELS[status] || status
}
