# Veyora Current Architecture Audit (`00-current-architecture.md`)

## 1. Monorepo Topology

- **Apps**:
  - `apps/api`: Express.js + Mongoose + ioredis + BullMQ producers + Socket.IO (`@socket.io/redis-adapter`)
  - `apps/worker`: BullMQ background workers (`veyora-email`, `veyora-notifications`, `veyora-orders`, `veyora-payments`, `veyora-system`)
  - `apps/web`: Next.js App Router storefront (SSR + ISR + TanStack Query + Zustand)
  - `apps/admin`: Next.js App Router admin console (TanStack Query + Zustand + shadcn/ui)
- **Shared Packages**:
  - `@veyora/config`, `@veyora/types`, `@veyora/validators`, `@veyora/utils`

## 2. Runtime & Deployment

- **API & Worker (`render.yaml`, `scripts/start-render.cjs`)**:
  - On Render Free Tier (512 MB RAM), `scripts/start-render.cjs` spawns `apps/worker/dist/index.js` as a child process alongside `apps/api/dist/server.js` unless `ENABLE_EMBEDDED_WORKER=false`.
- **Web & Admin**: Deployed as separate Next.js apps on Vercel (`veyora-phi.vercel.app` and `veyora-roqy.vercel.app`).
- **Databases**:
  - MongoDB Atlas (`MongoDatabase.connect` in `apps/api/src/database/mongodb.ts`)
  - Upstash Redis (`RedisService` in `apps/api/src/database/redis.ts` and `apps/worker/src/queues/connection.ts`)
- **Media**: Cloudinary SDK (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_FOLDER=veyora`), though legacy/manual records in MongoDB also contain inline `data:image/webp;base64,...` URLs.
