import { Registry, collectDefaultMetrics, Counter, Histogram, Gauge } from 'prom-client';

// One registry for the whole app
export const register = new Registry();

// ─── Default metrics (FREE — always include these) ──────────────────────────
// Automatically collects: Node.js heap, event loop lag, CPU usage,
// active handles, GC stats — everything you need to monitor Node health
collectDefaultMetrics({ register });

// ─── HTTP metrics ────────────────────────────────────────────────────────────
export const httpRequestCounter = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  // These buckets cover 5ms → 10s — good for APIs
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

// ─── Database metrics ─────────────────────────────────────────────────────────
export const dbQueryDuration = new Histogram({
  name: 'db_query_duration_seconds',
  help: 'Duration of database queries in seconds',
  labelNames: ['operation', 'table'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
  registers: [register],
});

// ─── Business metrics (customise these for your app) ─────────────────────────
export const activeUsers = new Gauge({
  name: 'active_users_total',
  help: 'Number of currently active users',
  registers: [register],
});

export const ordersCreated = new Counter({
  name: 'orders_created_total',
  help: 'Total number of orders created',
  labelNames: ['status'],
  registers: [register],
});