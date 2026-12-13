# Observability (Prometheus + Grafana)

Dev Compose (`docker-compose.dev.yml`) scrapes app `/metrics` endpoints and infra exporters into Prometheus; Grafana reads Prometheus and provisions the **Auction Market Services** dashboard.

## Scrape topology

Prometheus pulls every **15s** (`infra/prometheus/prometheus.yml`). Grafana is at host port **3003**; Prometheus at **9090**.

```mermaid
flowchart LR
  Auth[auth_3002]
  Items[items_3001]
  Chat[chat_3000]
  Worker[items_worker_9100]
  MongoExp[mongodb_exporter_9216]
  RedisExp[redis_exporter_9121]
  Rabbit[rabbitmq_15692]
  Prom[Prometheus]
  Graf[Grafana]

  Auth -->|/metrics| Prom
  Items -->|/metrics| Prom
  Chat -->|/metrics| Prom
  Worker -->|/metrics| Prom
  MongoExp --> Prom
  RedisExp --> Prom
  Rabbit --> Prom
  Prom --> Graf
```

## What each service records

Shared package [`packages/metrics`](../../packages/metrics) (`@auction-market/metrics`) owns the registry, HTTP RED helpers, and worker counter. Every process also enables Node default metrics via `collectDefaultMetrics`.

```mermaid
flowchart TD
  MetricsPkg["@auction-market/metrics"]
  Auth[auth Express]
  Items[items Express]
  Chat[chat node_http]
  Worker[items_worker]
  Prom[Prometheus]

  MetricsPkg --> Auth
  MetricsPkg --> Items
  MetricsPkg --> Chat
  MetricsPkg --> Worker

  Auth -->|"HTTP RED + /metrics on :3002"| Prom
  Items -->|"HTTP RED + /metrics on :3001"| Prom
  Chat -->|"health/metrics HTTP only on :3000"| Prom
  Worker -->|"jobs + /metrics on :9100"| Prom
```

| Service | How metrics are exposed | Custom events |
| --- | --- | --- |
| **auth** | Express middleware + `GET /metrics` on `:3002` | HTTP request count + duration |
| **items** | Express middleware + `GET /metrics` on `:3001` | HTTP request count + duration |
| **chat** | Plain `node:http` `/metrics` (and health) on `:3000` | HTTP for those paths only — Socket.IO traffic is **not** in HTTP RED |
| **items-worker** | Dedicated metrics server on `METRICS_PORT` (default **9100**) | `worker_jobs_processed_total` per consumed job |

## Worker job events

After each Rabbit consume attempt, the worker increments `worker_jobs_processed_total` with queue + result labels.

```mermaid
flowchart LR
  QProcess[batch.process]
  QDelete[batch.delete]
  QAnalytics[analytics.report.generate]
  Worker[items_worker]
  Counter["worker_jobs_processed_total"]

  QProcess --> Worker
  QDelete --> Worker
  QAnalytics --> Worker
  Worker -->|"result=success"| Counter
  Worker -->|"result=failed"| Counter
  Worker -->|"result=skipped"| Counter
```

| Label | Values |
| --- | --- |
| `queue` | `batch.process`, `batch.delete`, `analytics.report.generate` |
| `result` | `success` (acked), `failed` (nack, no requeue), `skipped` (missing id / claim lost / already done) |
| `service` | `items-worker` (default registry label) |

## Metric inventory

| Source | Metrics | Labels |
| --- | --- | --- |
| Custom HTTP | `http_requests_total`, `http_request_duration_seconds` | `method`, `route`, `status_code`, `service` |
| Custom worker | `worker_jobs_processed_total` | `queue`, `result`, `service` |
| Default Node | e.g. `process_cpu_seconds_total`, `process_resident_memory_bytes`, event-loop / heap / GC series | `service` (default label) |
| Redis exporter | e.g. `redis_connected_clients`, `redis_memory_used_bytes` | exporter labels |
| MongoDB exporter | e.g. `mongodb_ss_connections` (`conn_type`) | exporter labels |
| RabbitMQ prometheus plugin | e.g. `rabbitmq_queue_messages` | exporter labels |

## Grafana dashboard panels

Provisioned from `infra/grafana/dashboards/services.json` (**Auction Market Services**):

- HTTP request rate, latency p95, 5xx rate
- Process RSS memory, process CPU
- Worker job rate (`rate(worker_jobs_processed_total[1m])` by queue/result)
- Redis clients / memory, MongoDB connections, RabbitMQ queue depth

## Notes

- Observability stack is wired in **dev Compose only** (`docker-compose.dev.yml`)
- RabbitMQ metrics come from the custom image in `infra/rabbitmq` (prometheus plugin enabled at build time)
- Grafana local defaults: user/password `admin` / `admin`, anonymous **Viewer** enabled — local-dev only, same class as Rabbit `guest`/`guest`
- JWT PEMs under `keys/` stay gitignored; they are never part of the metrics path
