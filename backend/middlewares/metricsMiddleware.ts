import { Request, Response, NextFunction } from 'express';
import { httpRequestCounter, httpRequestDuration } from '../controllers/MetricsControllers.js';

export function metricsMiddleware(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;

    // Normalise route — avoids high-cardinality like /users/123, /users/456
    // Use req.route?.path if available, otherwise fall back to pathname
    const route = req.route?.path ?? req.path ?? 'unknown';

    const labels = {
      method: req.method,
      route,
      status_code: String(res.statusCode),
    };

    httpRequestCounter.inc(labels);
    httpRequestDuration.observe(labels, duration);
  });

  next();
}