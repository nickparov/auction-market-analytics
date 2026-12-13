import type { IncomingMessage, ServerResponse } from 'node:http'
import type { ServiceMetrics } from './createServiceRegistry.js'
import { normalizeRoute } from './normalizeRoute.js'

const METRICS_PATH = '/metrics'

export type PlainHttpMetrics = {
  // Returns true when the request was handled as /metrics.
  tryHandleMetrics: (request: IncomingMessage, response: ServerResponse) => Promise<boolean>
  observeRequest: (
    request: IncomingMessage,
    response: ServerResponse,
    statusCode: number,
    startedAtNs: bigint,
  ) => void
}

// Path-based /metrics + request observation helpers for plain node:http servers (chat).
export function createPlainHttpMetrics(
  metrics: ServiceMetrics,
  serviceName: string,
): PlainHttpMetrics {
  return {
    async tryHandleMetrics(request, response) {
      const path = requestUrlPath(request)
      if (path !== METRICS_PATH) {
        return false
      }
      response.writeHead(200, { 'Content-Type': metrics.registry.contentType })
      response.end(await metrics.registry.metrics())
      return true
    },
    observeRequest(request, response, statusCode, startedAtNs) {
      const path = requestUrlPath(request)
      if (path === METRICS_PATH) {
        return
      }
      const durationSeconds = Number(process.hrtime.bigint() - startedAtNs) / 1e9
      const labels = {
        method: request.method ?? 'GET',
        route: normalizeRoute(path),
        status_code: String(statusCode),
        service: serviceName,
      }
      metrics.httpRequestsTotal.inc(labels)
      metrics.httpRequestDurationSeconds.observe(labels, durationSeconds)
    },
  }
}

function requestUrlPath(request: IncomingMessage): string {
  try {
    return new URL(request.url ?? '/', 'http://localhost').pathname
  } catch {
    return '/'
  }
}
