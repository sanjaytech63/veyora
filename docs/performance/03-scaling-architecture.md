# Veyora Scaling Architecture (`03-scaling-architecture.md`)

## Target Scaling Tiers

| Tier              | Concurrent Users | API Instances                                              | Worker Instances             | Redis Topology                                              | MongoDB Pool Budget                                   |
| ----------------- | ---------------- | ---------------------------------------------------------- | ---------------------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| Tier 1 (Baseline) | 100              | 1–2 (`ENABLE_EMBEDDED_WORKER=false` when worker separated) | 1 (`CONCURRENCY=5`)          | Upstash / Dedicated Redis (`noeviction` for BullMQ)         | `2 × 15 + 1 × 5 = 35` connections                     |
| Tier 2 (Growth)   | 250–500          | 2–3 stateless instances                                    | 1–2 (`CONCURRENCY=5–8`)      | Separate Cache Redis (TTL/LRU) + Queue Redis (`noeviction`) | `3 × 15 + 2 × 5 = 55` connections                     |
| Tier 3 (Scale)    | 1,000+           | 4+ horizontal instances behind Render/LB                   | 2+ autoscaled by queue depth | Dedicated Redis Cluster/Managed + CDN Edge ISR              | `4 × 15 + 2 × 5 = 70` connections (Atlas M10+ / Flex) |

## Connection Pool Formula

`TOTAL_CONNECTIONS = (API_INSTANCES × API_MAX_POOL_SIZE) + (WORKER_INSTANCES × WORKER_MAX_POOL_SIZE) + ADMIN_RESERVE`
Always keep `TOTAL_CONNECTIONS` below 70% of the MongoDB tier's `maxIncomingConnections` (e.g., 500 on Atlas M0, 1,500+ on M10).
