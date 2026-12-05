# Veyora Performance Baseline (`01-performance-baseline.md`)

## 1. Build, Typecheck, Lint & Test Baseline (Verified on `develop`)

- `npm run build:packages`: passes (`@veyora/config`, `@veyora/types`, `@veyora/validators`, `@veyora/utils`).
- `npm run typecheck`: passes across all 8 workspaces.
- `npm run lint`: passes (`eslint .`).
- `npm run format:check`: passes (`prettier --check .`).
- `npm test`:
  - `@veyora/api`: 28 test files, 381 tests passed.
  - `@veyora/web`: 21 test files, 171 tests passed.
  - `@veyora/admin`: 15 test files, 76 tests passed.
  - `@veyora/worker`: 1 test file, 10 tests passed.
  - `@veyora/utils`: 2 test files, 57 tests passed.
  - `@veyora/validators`: 1 test file, 48 tests passed.

## 2. Observed Production Measurements (Render Free Tier `veyora-api-1lig.onrender.com`)

- `GET /health/live`: `200 OK` (~2 ms server processing time).
- `GET /api/v1/products?limit=1` (pre-optimization): `~1.0 MB` payload (`etag: W/"f5fb8-..."`) due to 7 inline `data:image/webp;base64,...` images (77 KB–213 KB each).
- `GET /api/v1/storefront/categories` (pre-optimization): `~1.3 MB` payload (`etag: W/"143de7-..."`) due to inline Base64 category images.
- `GET /api/v1/storefront/homepage` (pre-compaction): Triggered `502 Bad Gateway` (`x-render-routing: no-deploy`) on 512 MB Render instance due to memory spike from multi-section product + Base64 aggregation and Redis serialization.
