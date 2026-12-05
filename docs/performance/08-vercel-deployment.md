# Veyora Vercel Deployment Guide (`08-vercel-deployment.md`)

## Storefront (`apps/web`)

- Root Directory: `apps/web`
- Environment Variables:
  - `NEXT_PUBLIC_API_URL=https://veyora-api-1lig.onrender.com/api/v1`
  - `NEXT_PUBLIC_SITE_URL=https://veyora-phi.vercel.app`
  - `INTERNAL_CACHE_SECRET=<server-only-secret>`
- Caching:
  - Public Server Component reads use `next: { revalidate: 60, tags: [...] }`.
  - On-demand invalidation via `POST /api/internal/cache/revalidate` with `x-internal-cache-secret`.
  - Never publicly cache `/cart`, `/checkout`, `/orders`, `/profile`, `/login`, `/register`.

## Admin Console (`apps/admin`)

- Root Directory: `apps/admin`
- Environment Variables:
  - `NEXT_PUBLIC_API_URL=https://veyora-api-1lig.onrender.com/api/v1`
- All `/admin/*` pages remain dynamic/authenticated (`Cache-Control: private, no-store`).
