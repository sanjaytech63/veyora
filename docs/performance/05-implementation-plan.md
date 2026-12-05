# Veyora Implementation Plan (`05-implementation-plan.md`)

1. **Phase 2 (Media Hygiene)**: Block `data:image/` Base64 persistence in `@veyora/validators` & API boundary; build `scripts/migrate-base64-to-cloudinary.ts` with `--execute`, dry-run default, cursor batching, and checkpoints.
2. **Phase 3 (MongoDB)**: Add role-aware connection pool configuration in `mongodb.ts`, `maxTimeMS` guards, lean projections, and verify indexes without duplicates.
3. **Phase 4 (Redis)**: Upgrade `CatalogCacheService` to versioned keys (`INCR`), singleflight + distributed Redis lock stampede protection, and `REDIS_URL` / `QUEUE_REDIS_URL` isolation support.
4. **Phase 5 (Express)**: Add `compression` (`threshold: 1024`), `Cache-Control` middleware (public vs `private, no-store`), and event-loop/RSS metrics.
5. **Phase 6–8 (Worker, Web, Admin)**: Non-blocking analytics/recently-viewed dispatch, Next.js ISR/tag caching + auth refresh hygiene, and server-side pagination + 300ms debounced search in Admin.
6. **Phase 9–16 (Safety, Infra, Load Testing, Runbooks)**: Regression verification for payments/orders/inventory, Render & Vercel configs (`render.yaml`), `scripts/load-test.k6.js`, and operational docs (`06`–`10`).
