import type { Express, Request, RequestHandler, Response } from 'express'
import type { ServiceMetrics } from './createServiceRegistry.js'
import { normalizeRoute } from './normalizeRoute.js'

const METRICS_PATH = '/metrics'

// Records HTTP RED metrics on the shared Express app and exposes GET /metrics for scrapes.
export function mountExpressMetrics(app: Express, metrics: ServiceMetrics, serviceName: string): void {
  app.use(createHttpMetricsMiddleware(metrics, serviceName))
  app.get(METRICS_PATH, createMetricsHandler(metrics))
}

export function createHttpMetricsMiddleware(
  metrics: ServiceMetrics,
  serviceName: string,
): RequestHandler {
  return (request, response, next) => {
    if (request.path === METRICS_PATH) {
      next()
      return
    }

    const start = process.hrtime.bigint()
    response.on('finish', () => {
      const durationSeconds = Number(process.hrtime.bigint() - start) / 1e9
      const routeTemplate = request.route?.path
        ? `${request.baseUrl}${String(request.route.path)}`
        : undefined
      const route = normalizeRoute(request.path, routeTemplate)
      const labels = {
        method: request.method,
        route,
        status_code: String(response.statusCode),
        service: serviceName,
      }
      metrics.httpRequestsTotal.inc(labels)
      metrics.httpRequestDurationSeconds.observe(labels, durationSeconds)
    })
    next()
  }
}

export function createMetricsHandler(metrics: ServiceMetrics): RequestHandler {
  return async (_request: Request, response: Response) => {
    response.setHeader('Content-Type', metrics.registry.contentType)
    response.end(await metrics.registry.metrics())
  }
}
