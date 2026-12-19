# Phase 0 baseline

Frozen 2026-12-18 (Africa/Dar_es_Salaam). Planning pack lives in the Project store (`docs/erp-refactor/`). Screenshots: `media/erp-refactor-plan/01`–`06`.

## Implementation base

- Repo: `paeltech/summit-erp`
- Clean SHA: `359c39f` on `cursor/cloudflare-workers-deploy-97de`
- Why not `main`: `main` (`a27d9c7`) has the admin app, but Worker Layerbase (`DEMO_MODE=false`, TCP path) is only on the deploy branch that serves localhost/live today.
- Dirty uncommitted Worker/auth edits in the original checkout were left untouched.

## Live Worker health

`GET https://summit-erp.hawksplc.workers.dev/api/health/db`

- `ok`: true
- `mode`: layerbase
- `seedVersion`: `2026-12-01-fg-materials-v1`
- `productCount`: 16
- `db`: summit erp (`summiterp`)

## Private admin `/api/*` (must never be public)

Current session-gated areas: products, inventory, production/quality/procurement, CRM, finance, fulfillment, workforce, admin, analytics, entities, workflows.

Future deny (not implemented in Phase 0): `/api/hr/*`, payroll, `/api/day-close/*`.

Ops-only, not a public product surface: `/api/health/db`, `/api/auth/*`, `/api/session`.

## Local ports

| App | URL |
|-----|-----|
| `apps/web` | http://127.0.0.1:3000 |
| `apps/public-api` | http://127.0.0.1:8788 |
| `apps/website` | http://127.0.0.1:3001 |

`apps/public-api` and `apps/website` are local scaffolds only. Do not deploy them. Production DNS is unchanged.
