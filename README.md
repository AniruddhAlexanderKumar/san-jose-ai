# San Jose AI Website

Static website + content-management backend for [sanjoseai.org](https://sanjoseai.org/).

- `sanjoseai/` — public static site (HTML/CSS/JS) and images
- `sanjoseai/backend/` — Express API (`/api/*`) with an admin panel (`/admin`) and a SQLite database
- `api/index.js` — Vercel serverless entry point wrapping the Express app
- `scripts/vercel-build.js` — assembles the static output (`public/`) for deployment

## Local development

Requires **Node.js 22.x** (pinned via `engines` and `.nvmrc`; `node:sqlite` fallback needs 22.5+).

```sh
npm install
cp .env.example .env   # then fill in the values (or use sanjoseai/backend/.env)
npm run dev
```

The site is served at `http://localhost:3456`, the admin panel at `http://localhost:3456/admin`.
(The backend can still be run standalone: `cd sanjoseai/backend && npm install && npm start`.)

## Deploying to Vercel

1. Import the repository at [vercel.com/new](https://vercel.com/new) — no extra configuration is
   needed. `vercel.json` builds the static site into `public/` and routes every `/api/*` request to
   the serverless function in `api/index.js`, which wraps the same Express app used locally.
   Set **Root Directory** to the repository root (leave it empty) and **Node.js Version** to `22.x`.
2. In **Project Settings → Environment Variables**, add:

   | Variable | Required | Purpose |
   | --- | --- | --- |
   | `JWT_SECRET` | yes | Signs admin auth tokens (e.g. `openssl rand -hex 32`) |
   | `ANTHROPIC_API_KEY` | for the agent widget | Powers the on-site AI assistant (`/api/agent/chat`) |
   | `ADMIN_DEFAULT_PASSWORD` | recommended | Initial `/admin` login password (user `admin`). If unset, a random one is generated on each cold start and printed to the function logs |
   | `ANTHROPIC_MODEL` | no | Override the agent model (default `claude-sonnet-4-5`) |
   | `DB_PATH` | no | Override the SQLite database file location (defaults to `backend/data.db` locally, `/tmp/data.db` on Vercel) |

3. Deploy. The public site, `/admin` panel, and `/api/*` endpoints all run on the same origin.

## Database drivers

`better-sqlite3` (native module) is an **optional** dependency so `npm install` can never fail the
build because of it. If its native binary is unavailable at runtime, the backend automatically
falls back to the built-in `node:sqlite` module (Node 22.5+). A build log line such as
`npm warn ... optional dependency failed` is harmless — the site runs on the fallback driver.

## Notes on persistence

On Vercel, only `/tmp` is writable and it is **ephemeral** (per serverless instance, wiped on cold
starts and deployments), so the SQLite database there is effectively reset-per-instance. That is
fine for the read-only agent context and for trying out the CMS, but contact-form messages,
newsletter signups, and admin content edits will **not** persist reliably in production. For a
production deployment, point the backend at a hosted database (e.g. Vercel Postgres, Turso/libSQL)
by adapting `sanjoseai/backend/db/schema.js`.
