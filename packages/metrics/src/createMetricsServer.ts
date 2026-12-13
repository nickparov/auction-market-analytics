import { createServer, type Server } from 'node:http'
import type { ServiceMetrics } from './createServiceRegistry.js'

export type MetricsServer = {
  readonly server: Server
  start: () => Promise<void>
  stop: () => Promise<void>
}

// Tiny dedicated HTTP server for processes without an API listener (items-worker).
export function createMetricsServer(
  metrics: ServiceMetrics,
  port: number,
): MetricsServer {
  const server = createServer(async (request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname
    if (path === '/metrics') {
      response.writeHead(200, { 'Content-Type': metrics.registry.contentType })
      response.end(await metrics.registry.metrics())
      return
    }
    if (path === '/health') {
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ status: 'ok' }))
      return
    }
    response.writeHead(404).end()
  })

  return {
    server,
    start: () =>
      new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(port, () => {
          server.off('error', reject)
          resolve()
        })
      }),
    stop: () =>
      new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error)
            return
          }
          resolve()
        })
      }),
  }
}
