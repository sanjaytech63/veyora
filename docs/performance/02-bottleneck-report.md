# Veyora Bottleneck Report (`02-bottleneck-report.md`)

## Bottleneck 1 — Inline Base64 Images in MongoDB (Critical)

- **File paths**: `packages/validators/src/products/*`, `apps/api/src/modules/catalog/models/*.model.ts`, `apps/api/src/modules/storefront/models/*.model.ts`
- **Root cause**: `url` / `image` / `logo` / `desktopImage` fields accept `data:image/...;base64,...` strings, inflating single product documents to ~1 MB and categories to ~1.3 MB.
- **Impact**: High memory pressure (OOM on 512 MB Render containers), slow TTFB/LCP, and Upstash Redis payload size errors.
- **Solution**: Reject `data:image/` strings in Zod validators & API boundaries (HTTP 422) and provide `scripts/migrate-base64-to-cloudinary.ts` to migrate existing records.
- **Risk / Rollback**: Low; existing records stay readable until migrated, and migration only overwrites URLs after verified Cloudinary upload.

## Bottleneck 2 — Uncompressed Express Responses & Missing Cache-Control Headers (High)

- **File path**: `apps/api/src/app.ts`, public catalog/storefront routers
- **Root cause**: No `compression` middleware; public GET endpoints lack `Cache-Control: public, s-maxage=..., stale-while-revalidate=...` and private endpoints lack `private, no-store`.
- **Impact**: 3–5x larger wire payloads and missed CDN/edge caching.
- **Solution**: Enable `compression({ threshold: 1024 })` and explicit `Cache-Control` middleware per route group.
- **Risk / Rollback**: Low; middleware can be toggled without schema changes.

## Bottleneck 3 — `SCAN`-Based Cache Invalidation & Missing Stampede Protection (High)

- **File path**: `apps/api/src/modules/catalog/services/catalog-cache.service.ts`
- **Root cause**: `invalidatePattern` runs Redis `SCAN` loops across `search:*`, `catalog:*`, `suggestions:*`, `storefront:*`; concurrent cold-cache requests trigger duplicate MongoDB queries.
- **Impact**: Under 500–1,000 VUs, cache invalidation adds Redis latency and cold cache causes MongoDB dogpile.
- **Solution**: Atomic `INCR` namespace versions (`catalog`, `storefront`), in-process singleflight map + Redis distributed lock (`SET key token NX PX ttl`) with bounded wait and fallback.
- **Risk / Rollback**: Medium; keep graceful Redis-down fallback to direct DB queries.

## Bottleneck 4 — Default Mongoose Pool Size & Heavy List Projections (Medium)

- **File paths**: `apps/api/src/database/mongodb.ts`, `apps/api/src/modules/catalog/services/product.service.ts`
- **Root cause**: Default `maxPoolSize` (100 per process) can exhaust Atlas M0/M10 limits when horizontally scaled; `getProducts` returns full gallery, description, and SEO fields on card/list views.
- **Solution**: Role-aware pool sizing (`MONGODB_MAX_POOL_SIZE`, default 15 for API, 5 for Worker), `.select()` + `.lean()` + `maxTimeMS(5000)` on list queries, and `compactProductForCard`.

## Bottleneck 5 — Embedded Worker & Synchronous Analytics Writes (Medium)

- **File paths**: `scripts/start-render.cjs`, `apps/api/src/modules/storefront/services/merchandising.service.ts`
- **Root cause**: Running 5 BullMQ workers inside the 512 MB API container shares heap/CPU with HTTP traffic; `recordRecentlyViewed` and `recordAnalyticsEvent` execute synchronous MongoDB writes on storefront requests.
- **Solution**: Support `ENABLE_EMBEDDED_WORKER=false` for dedicated `veyora-worker` scaling and non-blocking event dispatch.

## Bottleneck 6 — Admin Products/Inventory Client-Side Filtering (Medium)

- **File paths**: `apps/admin/src/app/products/products-list-client.tsx`, `apps/admin/src/app/inventory/inventory-list-client.tsx`
- **Root cause**: Fetching fixed `limit=50` / unbounded lists and filtering in browser memory breaks at scale.
- **Solution**: Server-side pagination (`page`, `limit=20`), debounced search (`300ms`), and server filters.
