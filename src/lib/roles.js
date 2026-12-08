/* The Mongoose schema spells the job seeker role "jobseeker", and some older
   responses say "seeker", so every role check goes through these two helpers. */

const SEEKER_ROLES = ['seeker', 'jobseeker']
const EMPLOYER_ROLES = ['employer', 'admin']

export function isSeeker(user) {
  return Boolean(user) && SEEKER_ROLES.includes(user.role)
}

export function isEmployer(user) {
  return Boolean(user) && EMPLOYER_ROLES.includes(user.role)
}
