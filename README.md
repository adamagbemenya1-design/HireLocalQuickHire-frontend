# HireLocal QuickHire

**Staff today, not next month.** HireLocal QuickHire is the same-day hiring board
for Ghanaian neighbourhood businesses. A shop, bar or restaurant posts a shift,
shares one application link, and hires someone who can start today — no
recruitment agency, no month-long search.

The pipeline is one line: **new → shortlisted → contacted → offer → hired →
completed**. Job seekers keep one profile and apply to any open shift in a tap.
Anything posted as a casual or one-off shift, or with a start day, is marked
**Quick hire** on the board.

This repository holds both halves of the app:

- `src/` — the React frontend
- `backend/` — the Express + MongoDB API it talks to
- `docs/` — API reference, deployment guide, product notes

## Stack

- React 19 + React Router 7
- Vite 6, Tailwind CSS v4 (design tokens and component classes live in `src/index.css`)
- Node + Express 5, Mongoose 9, MongoDB Atlas
- JWT sessions, bcrypt password hashing, helmet, rate limiting
- Cloudinary for profile photos (optional — see below)

---

## What each person can do

**A job seeker**
- Sign up with a name, phone number and area
- Build a profile: skills, area, availability, a short bio, a photo
- Browse open roles and apply in one tap; the same role cannot be applied to twice
- See every application and its stage
- Accept or decline a hiring offer
- Rate the business once the work is marked complete

**An employer**
- Post a job — it is live immediately, no waiting for approval
- Post shift details: category, day, hours and how many people are needed
- Copy the public apply link and share it on WhatsApp
- Shortlist, contact or reject applicants; send an offer with the pay and start day
- Confirm the hire once the worker accepts, then mark the work complete
- Rate the worker after completion

**A visitor** (no account)
- Read the public board, a job page and recent hires
- Apply from a job page with just a name, phone number and area

**An admin**
- Signs in at `/admin/login` (linked quietly from the home page footer); a
  non-admin account is told it has no access instead of being redirected
- Counts of accounts, jobs, applications and open reports
- Verify a business, suspend or restore an account, change a role, delete an account
- Take a job down with a note the employer can read, and restore it
- Work the report queue: resolve or dismiss, with a note

Browsing the **find a worker** page shows profiles (skills, area, rating) without
exposing anyone's phone number or email — contact starts with an application.

---

## Folder structure

```
HireLocal/
├── src/                        React app
│   ├── components/Cards.jsx    JobCard, WorkerCard, PersonCard, Stars
│   ├── lib/
│   │   ├── api.js              fetch wrapper: token, timeout, 401 handling, FormData
│   │   ├── session.js          token + cached details, profile normalisation
│   │   ├── roles.js            role checks
│   │   └── stages.js           the nine hiring statuses and their colours
│   ├── pages/
│   │   ├── Home.jsx            public landing page: jobs, workers, recent hires
│   │   ├── Dashboard.jsx       employer: jobs, applicants, offers, reviews
│   │   ├── FindWork.jsx        job seeker: apply, offers, applications
│   │   ├── JobPage.jsx         public job page, apply form, report button
│   │   ├── Workers.jsx         find a worker (search)
│   │   ├── WorkerProfile.jsx   one worker and their reviews
│   │   ├── Profile.jsx        edit profile, upload photo
│   │   ├── AdminLogin.jsx      admin sign-in at /admin/login
│   │   └── Admin.jsx           admin console
│   └── App.jsx                 routes
├── backend/
│   ├── config/                 db connection, DNS resolution for Atlas SRV
│   ├── controllers/            auth, job, application, public, admin, report, upload
│   ├── middleware/             auth, employerOnly, seekerOnly, adminOnly, optionalAuth
│   ├── models/                 user, job, application, review, report
│   ├── routes/                 one router per area
│   ├── services/cloudinary.js  signed upload, no SDK
│   ├── scripts/
│   │   ├── createAdmin.cjs     seed or promote an admin
│   │   ├── api-smoke.cjs       end-to-end API test (self-cleaning)
│   │   └── cleanup-smoke.cjs   removes records a crashed smoke run left behind
│   ├── utils/serialize.js      every response shape, in one file
│   └── server.js
├── docs/
│   ├── API.md                  every endpoint, with bodies and status codes
│   ├── DEPLOYMENT.md           Atlas, API host, Vercel, Cloudinary
│   ├── feature-cuts.md
│   ├── future-ai-roadmap.md
│   └── research-and-problem.md
├── .env.example                frontend build-time variables
├── vercel.json                 SPA rewrites and headers
└── backend/.env.example        API variables
```

---

## Running it locally

Two terminals. Requires Node 18+.

### 1. The API

```bash
cd backend
yarn install          # backend/ ships a yarn.lock, so use yarn here
cp .env.example .env  # then fill in MONGO_URI and JWT_SECRET
yarn dev              # nodemon, http://127.0.0.1:5000
```

Check it: `curl http://127.0.0.1:5000/api/health` should answer
`{"ok":true,"db":"connected",…}`. A `503` means MongoDB is unreachable — most
often the machine is not allowed in Atlas **Network Access**, or the cluster is
paused.

### 2. The web app

```bash
npm install
npm run dev           # http://127.0.0.1:5173
```

The Vite dev server proxies `/api` to `127.0.0.1:5000`, so no frontend
environment variable is needed locally.

### 3. An admin account

Public signup refuses the `admin` role, so the first one is seeded directly:

```bash
cd backend
node scripts/createAdmin.cjs you@example.com "a-password-of-12-chars" "Your Name"
```

Sign in with that account at `http://127.0.0.1:5173/admin/login` (or sign in
normally and open `/admin`). A non-admin account is refused there; the real
guard is the server, which answers `403` on every `/api/admin` route.

---

## Environment variables

### `backend/.env`

| Variable | Required | What it is |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string, with the database name in the path |
| `JWT_SECRET` | yes | Signs login tokens. Long, random, private |
| `PORT` | no (5000) | Port Express listens on |
| `FRONTEND_ORIGIN` | no | Browser origin(s) allowed by CORS, comma-separated |
| `CLOUDINARY_CLOUD_NAME` | no | Photo uploads |
| `CLOUDINARY_API_KEY` | no | Photo uploads |
| `CLOUDINARY_API_SECRET` | no | Photo uploads, used to sign the request |
| `TRUST_PROXY` | no | Set to `1` behind a host's proxy |
| `API_RATE_LIMIT_MAX` | no (600) | Requests per 15 minutes |
| `AUTH_RATE_LIMIT_MAX` | no (20) | Auth attempts per 15 minutes |

### Frontend

| Variable | Required | What it is |
| --- | --- | --- |
| `VITE_API_URL` | no | API origin when it is not the same origin. No trailing slash, no `/api` |

`.env` and `.env.local` are git-ignored. Never commit either — only the
`.env.example` files belong in the repository.

---

## Image uploads (Cloudinary)

The integration is built and will stay switched off until it has credentials:

1. Create a free account at <https://cloudinary.com>.
2. From the dashboard, copy **Cloud name**, **API Key** and **API Secret**.
3. Put them in `backend/.env` (see `backend/.env.example`) and restart the API.
4. Test: sign in, open **My profile**, upload a JPG under 2 MB.

Without the three variables, `POST /api/uploads/avatar` answers `503` and names
them; the rest of the app is unaffected. Uploads are validated before anything
is sent: JPG/PNG/WebP only, 2 MB maximum, and the file's magic bytes must match
what it claims to be. Nothing is ever written to this server's disk.

---

## Testing

The API has an end-to-end smoke test that drives the whole product against a
running server and cleans up every record it created:

```bash
cd backend
SMOKE_BASE=http://127.0.0.1:5000 node scripts/api-smoke.cjs
```

It covers 72 checks: signup and duplicate emails, case-insensitive login, role
guards, one-tap apply and duplicate applications, the full offer → accept →
confirm → complete → review flow, declining an offer (and that a declined offer
cannot be confirmed but can be re-offered), rating recalculation, public worker
search, reports, admin verification and suspension, job moderation, upload
limits (wrong type, over 2 MB), invalid JSON, a forged token and an unknown
endpoint. It needs a reachable database, and it
promotes its own throwaway user to admin through mongoose rather than
touching your real accounts.

Frontend build check:

```bash
npm run build
```

### What the test run found

Both bugs below were real, and both are fixed:

1. A populated `seeker` field made `seeker_id` render as an object-inspection
   string. Fixed in `utils/serialize.js` with `refId()`.
2. A reported job could be reported again by the same person, because the
   index was not unique. Fixed with a unique index plus an explicit check, so
   it answers `409` even on a brand-new database.

---

## Security behaviour worth knowing

- Passwords are bcrypt-hashed; a login failure says the same thing for a wrong
  email and a wrong password.
- Tokens are checked against the database on every request, so suspending an
  account or changing a role takes effect immediately rather than when the
  token expires.
- Role guards are server-side: `protect`, `employerOnly`, `seekerOnly`,
  `adminOnly`. Hiding a page in the browser is only a courtesy.
- A job belonging to someone else answers `404`, not `403`, so the API does not
  confirm other people's records exist.
- Admin accounts cannot suspend, demote or delete themselves.
- Request bodies are capped at 100 kB; a bad body or oversized payload answers
  JSON, not an HTML error page.
- Rate limits are tight on `/api/auth` and loose on the rest of the API.

---

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md): Atlas setup, API host, Vercel,
Cloudinary, and the after-deploy checklist. `vercel.json` is included for the
frontend.

---

## Known limitations

- **No email or SMS.** There is no verification mail, no offer notification and
  no password reset. Every update is seen by refreshing the page.
- **Photo uploads need Cloudinary credentials**, which are not in the repository.
  Until they are added, uploads answer `503` by design.
- **Payments are not part of the product.** Pay is a text field agreed between
  the two sides.
- **One offer per application**, and no counter-offers or chat.
- **No pagination on the public board** — the newest 24 roles and hires.
- **No automated frontend tests.** The API has the smoke test above; the React
  pages were checked by building them, not by a browser test suite.
- **The admin console assumes one or two moderators.** Its lists are 25 per page
  and there is no audit log beyond a report's note and who handled it.
