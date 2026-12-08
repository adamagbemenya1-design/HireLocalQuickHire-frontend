/* The API gives us a token on login and expects it back as
   "Authorization: Bearer <token>". It lives in localStorage so a page
   refresh keeps you signed in. */

const TOKEN_KEY = 'hl_token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* private mode or storage disabled: the page still works, you just log in again */
  }
}

/* Signing out also drops anything cached on this device about the account.
   A phone can be shared, so the next person to use this browser must never
   find the previous person's number or home area waiting in the apply box. */
export function clearToken() {
  setToken(null)
  try {
    localStorage.removeItem('hl_phone')
    localStorage.removeItem('hl_location')
  } catch {
    /* storage disabled: there was nothing cached to clear */
  }
}

/* The Express backend returns { id, name, email, role }.
   Older responses used a different shape with
   full_name / business_name, so one function maps whatever arrives
   into the shape the pages read. */
export function normalizeUser(user) {
  if (!user) return null
  const name = user.name || user.full_name || user.business_name || user.email || ''
  return {
    ...user,
    id: user.id || user._id,
    name,
    full_name: user.full_name || name,
    business_name: user.business_name || (user.role === 'employer' ? name : undefined),
    /* the worker profile fields, defaulted so a page can read them safely */
    skills: user.skills || [],
    area: user.area || user.location || '',
    availability: user.availability || [],
    bio: user.bio || '',
    avatar_url: user.avatar_url || '',
    rating_avg: user.rating_avg || 0,
    review_count: user.review_count || 0,
    is_guest: Boolean(user.is_guest)
  }
}
