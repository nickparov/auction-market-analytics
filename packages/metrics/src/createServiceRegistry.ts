import { Registry, collectDefaultMetrics, Counter, Histogram } from '@prometheus-io/client'

export type ServiceMetrics = {
  readonly registry: Registry
  readonly httpRequestsTotal: Counter<'method' | 'route' | 'status_code' | 'service'>
  readonly httpRequestDurationSeconds: Histogram<'method' | 'route' | 'status_code' | 'service'>
  readonly jobsProcessedTotal: Counter<'queue' | 'result' | 'service'>
}

// One registry per process, labeled by service name for multi-target scrape dashboards.
export function createServiceMetrics(serviceName: string): ServiceMetrics {
  const registry = new Registry()
  registry.setDefaultLabels({ service: serviceName })
  collectDefaultMetrics({ register: registry })

  const httpRequestsTotal = new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code', 'service'] as const,
    registers: [registry],
  })

  const httpRequestDurationSeconds = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status_code', 'service'] as const,
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [registry],
  })

  const jobsProcessedTotal = new Counter({
    name: 'worker_jobs_processed_total',
    help: 'Total worker jobs processed by queue and result',
    labelNames: ['queue', 'result', 'service'] as const,
    registers: [registry],
  })

  return {
    registry,
    httpRequestsTotal,
    httpRequestDurationSeconds,
    jobsProcessedTotal,
  }
}
