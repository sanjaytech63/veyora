# Veyora Load Test Results (`09-load-test-results.md`)

## Execution Status

- **Script created**: `scripts/load-test.k6.js` (supports `PROFILE=100`, `500`, `1000`).
- **Not yet executed against staging**: Load testing was not executed in this session because no staging API/k6 runner with production-like dataset is provisioned locally.

## How to Run Against Staging

```bash
BASE_URL=https://staging-api.veyora.com/api/v1 PROFILE=100 k6 run scripts/load-test.k6.js
BASE_URL=https://staging-api.veyora.com/api/v1 PROFILE=500 k6 run scripts/load-test.k6.js
BASE_URL=https://staging-api.veyora.com/api/v1 PROFILE=1000 k6 run scripts/load-test.k6.js
```

Record measured p50/p95/p99 latency, RPS, error %, RSS memory, MongoDB active connections, and Redis hit ratio here after each staging run.
