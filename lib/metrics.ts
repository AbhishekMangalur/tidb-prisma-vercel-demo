import client from "prom-client";

const register = new client.Registry();

// Prevent duplicate default metrics in dev/k8s
client.collectDefaultMetrics({
  register,
});

// --------------------
// SINGLETON METRICS
// --------------------

// Counter
export const httpRequestsTotal =
  (global as any).httpRequestsTotal ||
  new client.Counter({
    name: "http_requests_total",
    help: "Total number of HTTP requests",
    labelNames: ["method", "route", "status"],
  });

// Histogram
export const httpRequestDuration =
  (global as any).httpRequestDuration ||
  new client.Histogram({
    name: "http_request_duration_seconds",
    help: "Request duration in seconds",
    labelNames: ["method", "route", "status"],
    buckets: [0.1, 0.3, 0.5, 1, 2, 5],
  });

// store globally (prevents duplicates in Next.js + K8s)
(global as any).httpRequestsTotal = httpRequestsTotal;
(global as any).httpRequestDuration = httpRequestDuration;

// --------------------
// REGISTER METRICS ONLY ONCE
// --------------------
if (!register.getSingleMetric("http_requests_total")) {
  register.registerMetric(httpRequestsTotal);
}

if (!register.getSingleMetric("http_request_duration_seconds")) {
  register.registerMetric(httpRequestDuration);
}

export default register;