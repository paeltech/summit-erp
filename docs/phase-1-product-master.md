# Phase 1 — ERP product master

Wine finished goods now carry **brand, vintage, origin, and ABV**.

## Seed

`SEED_VERSION` is `2026-12-18-wine-attrs-v1`.

- `pnpm db:seed` is idempotent. If `erp_meta.seed_version` already exists, fixtures are left unchanged.
- After a seed bump, reload Layerbase with `pnpm db:seed -- --force`. That rewrites ERP fixtures, including `p-red`, `p-white`, and `p-noir`.

## Publish eligibility

`isPublishEligible(product)` is true only when `status === 'approved'`. Draft and legacy `Active` rows stay unpublished.

## UI tests

User-facing screens are covered by `pnpm test:ui` (`@nuxt/test-utils` + happy-dom). Playwright is not a close gate.

## Public projection

`projectErpProductToPublic` in `packages/contracts` copies ERP identity and wine attrs only. `unitCost`, BOM, stock, and recipe stay off that projection. Admin product GET may still return `unitCost` to inventory roles.
