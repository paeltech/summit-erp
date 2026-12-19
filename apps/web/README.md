# Summit ERP (web)

Nuxt 4 · Tailwind v4 · shadcn-style UI · Layerbase PostgreSQL + Better Auth · Drizzle

Journey-led wine / juice / CSD operating system covering **Make & Trace**, **Sell & Settle** (full CRM), and **Run & Improve**, with trusted drillable charts.

## Node version

Requires Node `^22.21.0 || ^24.11.0 || >=26.0.0` (pinned in `.nvmrc` / `package.json` `engines` to **24.22.3**).

```bash
# Homebrew (this machine)
brew install node@24 && brew unlink node && brew link --force --overwrite node@24
node -v   # expect v24.22.3+

# or nvm / fnm
nvm install   # reads .nvmrc
# fnm use
```

## Quick start

```bash
cd apps/web
pnpm install
# Ensure apps/web/.env exists (from Layerbase credentials). Never commit it.
pnpm dev
```

Open http://localhost:3000 and sign in.

### Layerbase mode (default when `DATABASE_URL` is set and `DEMO_MODE=false`)

- Auth: Better Auth at `/api/auth/*` against Layerbase Postgres
- Domain journeys (procurement → finance, CRM, admin config/roles/labels): Drizzle tables via `getDb()`, seeded and durable across restarts
- Seeded admin (if created by setup): `admin@summit.local` / `summit123`
- Health: `GET /api/health/db` should return `{ ok: true, mode: "layerbase" }`

```bash
pnpm db:push:erp   # additive ERP tables (safe with existing Auth tables)
pnpm db:seed       # idempotent fixtures; skips when erp_meta.seed_version already exists
pnpm db:seed -- --force  # reload fixtures after a SEED_VERSION bump (wine attrs, etc.)
pnpm db:verify     # mutate → clear cache → reload smoke
```

### Demo mode (`DEMO_MODE=true`)

In-memory domain fixtures + cookie sessions at `/api/demo-auth/*` (no Postgres writes).

Demo users (password `summit123`):

- `admin@summit.local`
- `receiving@summit.local`
- `quality@summit.local`
- `production@summit.local`
- `sales@summit.local`
- `finance@summit.local`

## Environment

`.env` is gitignored. Expected keys:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Layerbase Postgres (pooled) connection string |
| `DATABASE_URL_DIRECT` | Same or direct URL for migrations |
| `BETTER_AUTH_SECRET` | App signing secret for Better Auth |
| `BETTER_AUTH_URL` | App origin (e.g. `http://localhost:3000`) |
| `DEMO_MODE` | `false` for Layerbase auth; `true` for local demo cookies |

Promote credentials with:

```bash
# If you still have summiterp-credentials.env, rename/copy it to .env then set DEMO_MODE=false
```

## Cloudflare Workers

Deploy target: Nitro `cloudflare_module` → Worker `summit-erp` on account `b4cf2419d2ee94871ee3092b6ba639b2`.

```bash
# one-time
npx wrangler login
export CLOUDFLARE_ACCOUNT_ID=b4cf2419d2ee94871ee3092b6ba639b2

# deploy (builds + wrangler deploy). workers.dev URLs are public unless Access is set.
# Use `pnpm run deploy` or `pnpm cf:deploy` — bare `pnpm deploy` is a pnpm workspace command.
pnpm run deploy
```

Optional Layerbase secrets (names only; never commit values):

```bash
printf '%s' "$DATABASE_URL" | npx wrangler secret put DATABASE_URL
printf '%s' "$BETTER_AUTH_SECRET" | npx wrangler secret put BETTER_AUTH_SECRET
printf '%s' "$BETTER_AUTH_URL" | npx wrangler secret put BETTER_AUTH_URL
# then set DEMO_MODE=false in wrangler.jsonc vars (or dashboard) for persistence
```

`wrangler.jsonc` ships `DEMO_MODE=false` / `NUXT_PUBLIC_DEMO_MODE=false` so Workers use Layerbase. Requires secrets below.

## Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Local development |
| `pnpm build` | Production build |
| `pnpm preview` | Cloudflare Workers local preview (`build` + `wrangler dev`) |
| `pnpm deploy` | Build + deploy to Cloudflare Workers |
| `pnpm cf-typegen` | Generate Wrangler binding types |
| `pnpm test` | Unit + API tests (starts local admin server for API) |
| `pnpm test:unit` | Domain unit tests |
| `pnpm test:api` | HTTP tests against `/api/*` |
| `pnpm test:layerbase` | Layerbase durability (`REQUIRE_LAYERBASE=true`; 0 skips) |
| `pnpm test:ui` | Vitest + `@nuxt/test-utils` + happy-dom screen tests (close gate; Playwright is not used) |
| `pnpm test:e2e` | Alias of `pnpm test:ui` |
| `pnpm test:worker` | Worker preview health (`WORKER_BASE_URL`, default `:8787`) |
| `pnpm db:generate` | Drizzle migration files |
| `pnpm db:push` | Full drizzle-kit push (may prompt on Auth tables) |
| `pnpm db:push:erp` | Additive ERP-only schema (recommended) |
| `pnpm db:seed` | Idempotent ERP seed into Layerbase (`--force` to rewrite) |
| `pnpm db:verify` | Restart-persistence smoke against Layerbase |

Auth tables are provisioned by Layerbase Auth Server. ERP aggregates live in `erp_*` tables plus `journal_events` / `memberships` (legacy sketches `inventory_lots`, `crm_accounts` remain unused).

## Architecture notes

- Server commands enforce RBAC + business rules (capacity, QC hold, ATP).
- Quantity axes stay separate: physical / eligible / reserved / available.
- Charts declare `metricId` and link to source registers (CORE-012).
- Offline drafts (`/api/integrations/drafts`) never post stock until acknowledged.
