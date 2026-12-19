# Summit ERP

Integrated manufacturing and enterprise management for Summit Wine — journey-led across **Make & Trace**, **Sell & Settle**, and **Run & Improve**.

## Sources

- Product docs in [`documents/`](documents/)
- Paper designs: [Summit ERP](https://app.paper.design/file/01M4Y2X4GBYSQK5RSE0CJSQ20P/p-7-0)

## Application

The Nuxt admin app lives in [`apps/web`](apps/web). See that README for setup, demo users, Layerbase Auth, and scripts.

Phase 0 also scaffolds local-only `apps/public-api` (health on `:8788`) and `apps/website` (`:3001`). Do not deploy those Workers. Shared public DTOs live in `packages/contracts`.

```bash
pnpm install
pnpm --filter web dev
```

Workspace tests (from repo root):

```bash
pnpm test              # unit + API
pnpm test:layerbase    # DEMO_MODE=false; fails if DATABASE_URL missing
pnpm test:ui           # Vitest happy-dom UI screens (Playwright is not the close gate)
```

## Stack

Nuxt 4 · Tailwind CSS v4 · shadcn-vue patterns · Layerbase PostgreSQL · Better Auth · Drizzle · Zod · Vitest
