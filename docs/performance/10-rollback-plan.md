# Veyora Rollback Plan (`10-rollback-plan.md`)

1. **Application Code Rollback (Render / Vercel)**:
   - Render: Roll back to the previous verified deploy in Render Dashboard → Deploys, or `git revert <commit>` and push to `main`.
   - Vercel: Promote the previous production deployment in Vercel Dashboard → Deployments.
2. **Base64 Validator Rollback**:
   - If an external/legacy client requires temporary Base64 acceptance, revert `packages/validators/src/products/media-url.ts` usages while completing client migration.
3. **Media Migration Rollback**:
   - Run `scripts/migrate-base64-to-cloudinary.ts` in `--execute` only after verifying dry-run output; keep MongoDB Atlas snapshot taken prior to `--execute` so documents can be restored if needed.
4. **Redis Cache Rollback**:
   - `CatalogCacheService` degrades gracefully when Redis is unavailable (`get` returns `null`, `getOrSet` falls back to direct DB query).
