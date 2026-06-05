# Buddy Script — Social Feed

A full-stack social feed built from the provided **Buddy Script** HTML/CSS template. The static
Login, Registration and Feed pages are converted into a React SPA backed by an Express/MongoDB API,
**without changing the original design**.

- **Language:** TypeScript end-to-end (strict mode), with a shared `@appify/shared` package that gives
  the client and server one compiler-enforced API contract
- **Frontend:** React 18 + Vite, React Router, TanStack Query
- **Backend:** Node.js + Express REST API (run with `tsx`)
- **Database:** MongoDB (Mongoose)
- **Media:** Cloudinary (CDN + on-the-fly image transforms)
- **Auth:** JWT access + refresh tokens in **httpOnly cookies** with double-submit CSRF

---

## Features

Everything in the brief is implemented:

| Requirement | Status |
|---|---|
| Register (first name, last name, email, password), login, logout | ✅ |
| Feed is a protected route (logged-in only) | ✅ server-enforced |
| All users see every **public** post, newest first | ✅ keyset pagination |
| Create posts with text **and/or** image | ✅ Cloudinary upload |
| Reaction state shown correctly (like/unlike) | ✅ optimistic UI |
| Multi-emoji reactions (👍❤️😆😮😢😡) on posts, comments and replies | ✅ |
| Comments, replies, and their reaction system | ✅ |
| Show who reacted to a post / comment / reply | ✅ modal |
| Public vs Private posts (private = author only) | ✅ enforced in the query |

---

## Project structure

```
appify_task/
├── shared/                 # @appify/shared — types shared by client & server
│   └── src/                # reactions, dto (FeedItem, CommentDTO…), api (error envelope)
├── server/                 # Express REST API (TypeScript, run via tsx)
│   ├── src/
│   │   ├── models/         # User, Post, Comment, Reaction, RefreshToken (typed schemas)
│   │   ├── controllers/    # auth, post, comment, reaction
│   │   ├── routes/         # /api/v1/*
│   │   ├── middleware/     # auth, csrf, validate, rateLimit, upload, errors
│   │   ├── services/       # visibility, reactions (txn), hydrate, serialize
│   │   ├── validators/     # zod schemas
│   │   └── config/         # env (zod-validated), db, cloudinary
│   ├── scripts/            # seed.ts, reconcile.ts
│   └── tests/              # vitest + supertest + in-memory Mongo
├── client/                 # React + Vite SPA (TypeScript)
│   ├── public/assets/      # the original template's css / images / fonts (verbatim)
│   └── src/
│       ├── pages/          # Login, Register, Feed
│       ├── components/     # layout, feed, comments, common
│       ├── hooks/          # useFeed, useComments, useReactionToggle
│       ├── api/            # axios client + endpoint modules
│       └── auth/           # AuthProvider + route guards
└── tsconfig.base.json      # shared strict TS config
```

---

## Getting started

### Prerequisites
- Node.js 18+ (built on 20)
- A MongoDB connection string — **MongoDB Atlas** is recommended (it's a replica set, so the
  reaction transactions work). A local standalone Mongo also works (reactions fall back to a
  non-transactional path).
- A free **Cloudinary** account (optional — text-only posts work without it)

### 1. Install
```bash
npm install            # installs both workspaces (server + client)
```

### 2. Configure the server
```bash
cp server/.env.example server/.env
```
Edit `server/.env` and set:
- `MONGODB_URI` — your Atlas connection string
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` — two different long random strings:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — from your Cloudinary
  dashboard (leave blank to disable image uploads)

The client needs no config in dev — Vite proxies `/api` to the server.

### 3. (Optional) Seed demo data
```bash
npm run seed
```
Creates 5 users (password **`Password123`** for all) with a realistic mix of public/private posts,
comments, replies and reactions:

| Email | |
|---|---|
| `karim@demo.test` | owns private posts |
| `radovan@demo.test` | |
| `ryan@demo.test` | |
| `dylan@demo.test` | owns private posts |
| `sarah@demo.test` | |

### 4. Run
```bash
npm run dev            # starts API (:4000) and client (:5173) together
```
Then open **http://localhost:5173**.

Or run them separately:
```bash
npm run dev:server
npm run dev:client
```

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Run API + client in dev |
| `npm run seed` | Seed demo data |
| `npm test` | Run the backend integration tests |
| `npm run typecheck` | Strict `tsc --noEmit` across shared + server + client |
| `npm run build` | Typecheck and production-build the client |
| `npm run reconcile --workspace server` | Recompute denormalised counters from source of truth |

> The server runs TypeScript directly via **`tsx`** (no separate build step); `npm run typecheck`
> is the compile-time gate. The `@appify/shared` package is consumed as source, so there's nothing
> to build before running.

---

## Testing

```bash
npm test
```
Four high-value integration tests (Vitest + Supertest + in-memory MongoDB), real cookies, real HTTP:

1. **auth** — register sets httpOnly cookies, `/me`, logout, protected-route 401, CSRF enforced
2. **privacy** — a private post is invisible to other users through **every** read path and 404s
   (feed, direct GET, comments, reactions) while remaining visible to its author
3. **reaction** — set / switch / remove without stacking, who-reacted, feed reflects viewer reaction
4. **feed** — newest-first ordering and stable, non-overlapping cursor pagination

---

## Security highlights

- **Cookie-based JWT** (access 15m + refresh 30d) in **httpOnly + Secure + SameSite** cookies —
  a stored XSS cannot read the session. Refresh-token **rotation** with a server-side token store.
- **Double-submit CSRF** on every mutating request (the readable `csrf` cookie is echoed in a header).
- **argon2id** password hashing; constant-time login (no account-enumeration oracle).
- **Privacy enforced in one shared query predicate** used by every read/write path — a private post
  cannot leak, and unauthorized reads **404 (not 403)** so existence isn't disclosed.
- **zod** validates every input and forces primitives (NoSQL-injection defence); user text is stored
  as plain text and escaped by React on render (no `dangerouslySetInnerHTML`).
- **helmet** security headers + strict CSP, **CORS** with credentials locked to one origin,
  **rate limiting** on auth and write endpoints, server-validated image uploads (type/size + Cloudinary).

## Designed for scale

- **Keyset (cursor) pagination** everywhere — O(page) at any depth, stable against new posts.
- **Denormalised counters** (`$inc`) so the feed never aggregates on read; a `reconcile` script heals drift.
- **Batched hydration** — each feed page is ~2–3 queries total (posts + the viewer's reactions +
  authors), never N+1.
- **Stateless API** (cookie-JWT, no per-request DB lookup) → horizontally scalable.
- Honest demo-vs-production split: Redis caching, sharding, and read replicas are the next steps.
