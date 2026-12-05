# Veyora Render Deployment Guide (`07-render-deployment.md`)

## Free Tier (Baseline / Staging)

- Single Web Service (`veyora-api`) running `node scripts/start-render.cjs`.
- Keep `REDIS_URL` with `rediss://` (Upstash TLS) and `REDIS_TLS=true`.
- Keep `MONGODB_MAX_POOL_SIZE=15` and ensure no Base64 images remain in MongoDB.

## Scaled Production (250–1,000+ Concurrent Users)

1. Set `ENABLE_EMBEDDED_WORKER=false` on `veyora-api` so API instances remain stateless and dedicated to HTTP/Socket.IO.
2. Deploy `veyora-worker` as a dedicated Render Background Worker (`npm run start --workspace=@veyora/worker`, `WORKER_MONGODB_MAX_POOL_SIZE=5`, `CONCURRENCY=5`).
3. Scale `veyora-api` horizontally (2+ instances) and upgrade MongoDB Atlas & Redis tiers based on measured pool and throughput metrics.
4. Set `healthCheckPath: /health/live` (and monitor `/health/ready` externally).
