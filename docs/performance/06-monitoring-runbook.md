# Veyora Monitoring Runbook (`06-monitoring-runbook.md`)

## Endpoints

- `GET /health/live`: Process liveness probe.
- `GET /health/ready`: MongoDB + Redis readiness probe.
- `GET /metrics`: Prometheus metrics (HTTP latency, status codes, memory RSS, heap usage, event loop).

## Alerts & Remediation

| Alert                  | Threshold                             | Cause                                  | Action                                                                                                   |
| ---------------------- | ------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| High 5xx / 502 rate    | `> 1%` for 2m                         | Container OOM or DB disconnect         | Check Render logs; verify `compactProductForCard` & no Base64 records; scale RAM/instances               |
| API p95 latency spike  | `> 400ms` cached / `> 800ms` uncached | Redis miss storm or slow Mongo query   | Check `CatalogCacheService.getStats()` (`lockContentions`, `oversizedSkips`) & Atlas slow query profiler |
| Redis eviction warning | `evicted_keys > 0` on BullMQ          | Non-`noeviction` Redis used for queues | Point `QUEUE_REDIS_URL` to dedicated `noeviction` Redis                                                  |
| BullMQ backlog growing | Waiting jobs `> 500` for 5m           | Worker down or low concurrency         | Check `veyora-worker` logs and increase `CONCURRENCY` or worker count                                    |
