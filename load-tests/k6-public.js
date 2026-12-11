// Load test for the public Farm Intellect pages.
//
// Open source (k6, Apache 2.0) and free. Run it yourself:
//   k6 run load-tests/k6-public.js
//   BASE_URL=http://localhost:4173 k6 run load-tests/k6-public.js   (local preview)
//
// This is deliberately small: 5 virtual users for 30 seconds. It is a smoke
// test of p95 latency and error rate, not a capacity test. Do not point it at
// the live site on a schedule or in a loop: Vercel Hobby has a request budget
// and a deploy cap, and repeated load from one client can get the account
// flagged. Ask before running it against production, and run it once.

import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "https://farminggamma.vercel.app";

const errorRate = new Rate("errors");
const coldStart = new Trend("first_request_ms", true);

export const options = {
  vus: 5,
  duration: "30s",
  thresholds: {
    // Public pages should answer well inside two seconds at p95.
    http_req_duration: ["p(95)<2000"],
    errors: ["rate<0.01"],
  },
};

const pages = ["/", "/login", "/sms-register"];

export default function () {
  pages.forEach((path, index) => {
    const res = http.get(`${BASE_URL}${path}`, {
      tags: { page: path },
      headers: { Accept: "text/html" },
    });
    const ok = check(res, {
      "status is 200": (r) => r.status === 200,
      "body is html": (r) => String(r.headers["Content-Type"] || "").includes("text/html"),
    });
    errorRate.add(!ok);
    // The first request of a run measures cold start on serverless hosts.
    if (__ITER === 0 && index === 0) coldStart.add(res.timings.duration);
    sleep(1);
  });
}
