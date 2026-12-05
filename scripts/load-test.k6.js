/* global __ENV */
import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

/**
 * Veyora Staging Load Test (k6)
 *
 * Usage:
 *   BASE_URL=https://staging-api.example.com/api/v1 k6 run scripts/load-test.k6.js
 *   BASE_URL=http://localhost:4000/api/v1 PROFILE=1000 k6 run scripts/load-test.k6.js
 */
const BASE_URL = __ENV.BASE_URL || "http://localhost:4000/api/v1";
const PRODUCT_SLUG = __ENV.PRODUCT_SLUG || "chanderi-silk-kurti-set-organza-dupatta";
const PROFILE = __ENV.PROFILE || "100";

const errorRate = new Rate("api_error_rate");
const homepageLatency = new Trend("homepage_duration_ms", true);
const productsLatency = new Trend("products_duration_ms", true);
const searchLatency = new Trend("search_duration_ms", true);
const pdpLatency = new Trend("pdp_duration_ms", true);

const stagesByProfile = {
  100: [
    { duration: "30s", target: 100 },
    { duration: "1m", target: 100 },
    { duration: "15s", target: 0 },
  ],
  500: [
    { duration: "45s", target: 250 },
    { duration: "45s", target: 500 },
    { duration: "2m", target: 500 },
    { duration: "30s", target: 0 },
  ],
  1000: [
    { duration: "1m", target: 500 },
    { duration: "1m", target: 1000 },
    { duration: "3m", target: 1000 },
    { duration: "30s", target: 0 },
  ],
};

export const options = {
  stages: stagesByProfile[PROFILE] || stagesByProfile["100"],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    api_error_rate: ["rate<0.005"],
    homepage_duration_ms: ["p(95)<400"],
    products_duration_ms: ["p(95)<400"],
    search_duration_ms: ["p(95)<400"],
  },
};

export default function () {
  const homeRes = http.get(`${BASE_URL}/storefront/homepage`);
  homepageLatency.add(homeRes.timings.duration);
  errorRate.add(homeRes.status >= 500 || homeRes.status === 0);
  check(homeRes, { "homepage 200": (r) => r.status === 200 });

  const listRes = http.get(`${BASE_URL}/products?limit=20&page=1`);
  productsLatency.add(listRes.timings.duration);
  errorRate.add(listRes.status >= 500 || listRes.status === 0);
  check(listRes, { "products 200": (r) => r.status === 200 });

  const searchRes = http.get(`${BASE_URL}/search?q=kurti`);
  searchLatency.add(searchRes.timings.duration);
  errorRate.add(searchRes.status >= 500 || searchRes.status === 0);
  check(searchRes, { "search 200": (r) => r.status === 200 });

  const pdpRes = http.get(`${BASE_URL}/products/${PRODUCT_SLUG}`);
  pdpLatency.add(pdpRes.timings.duration);
  errorRate.add(
    pdpRes.status >= 500 || pdpRes.status === 0 || (pdpRes.status !== 200 && pdpRes.status !== 404)
  );
  check(pdpRes, { "pdp 200 or 404": (r) => r.status === 200 || r.status === 404 });

  sleep(1);
}
