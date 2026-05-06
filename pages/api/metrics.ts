// import client from "prom-client";

// const register = new client.Registry();

// // Collect default metrics (CPU, memory, etc.)
// client.collectDefaultMetrics({ register });

// // Request counter
// export const httpRequestCounter = new client.Counter({
//   name: "http_requests_total",
//   help: "Total number of HTTP requests",
//   labelNames: ["method", "route", "status"],
// });

// // Request duration
// export const httpRequestDuration = new client.Histogram({
//   name: "http_request_duration_seconds",
//   help: "HTTP request duration in seconds",
//   labelNames: ["method", "route", "status"],
// });

// // Register metrics
// register.registerMetric(httpRequestCounter);
// register.registerMetric(httpRequestDuration);

// export default register;

import type { NextApiRequest, NextApiResponse } from "next";
import register from "../../lib/metrics";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  res.setHeader("Content-Type", register.contentType);

  const metrics = await register.metrics();

  res.status(200).send(metrics);
}