import { httpRequestsTotal, httpRequestDuration } from "./metrics";

export function trackRequest(req: any, res: any) {
  const end = httpRequestDuration.startTimer();

  res.on("finish", () => {
    httpRequestsTotal.inc({
      method: req.method,
      route: req.url,
      status: res.statusCode,
    });

    end({
      method: req.method,
      route: req.url,
      status: res.statusCode,
    });
  });
}