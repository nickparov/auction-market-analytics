# Main services

Runtime topology from Docker Compose (`docker-compose.dev.yml`) and nginx routing (`infra/nginx/nginx.dev.conf`).

```mermaid
flowchart LR
  Client[Browser]
  Nginx[nginx:80]
  UI[ui Vite]
  Auth[auth:3002]
  Items[items:3001]
  Worker[items-worker]
  Chat[chat:3000]
  Mongo[(mongo rs0)]
  Redis[(redis)]
  Rabbit[rabbitmq]
  Uploads[(items_uploads)]
  Google[GoogleOAuth]
  JwtKeys[JWT_PEM_keys]

  Client --> Nginx
  Nginx -->|SPA| UI
  Nginx -->|"/v1/auth"| Auth
  Nginx -->|"/v1/items /v1/item-batches /v1/analytics-reports /ws/items"| Items
  Nginx -->|"/ws/chat"| Chat
  Auth --> Mongo
  Items --> Mongo
  Chat --> Mongo
  Worker --> Mongo
  Items --> Redis
  Worker --> Redis
  Items --> Rabbit
  Worker --> Rabbit
  Items --> Uploads
  Worker --> Uploads
  Auth --> JwtKeys
  Items --> JwtKeys
  Chat --> JwtKeys
  Auth --> Google
```

## Async work queues (RabbitMQ)

Point-to-point durable queues; workers compete with `prefetch(1)`. Mongo claim-by-id is the real lock.

```mermaid
flowchart LR
  ItemsAPI[items API]
  QProcess[batch.process]
  QDelete[batch.delete]
  QAnalytics[analytics.report.generate]
  W1[items-worker]
  W2[items-worker]

  ItemsAPI -->|publish batchId| QProcess
  ItemsAPI -->|publish batchId| QDelete
  ItemsAPI -->|publish analyticsReportId| QAnalytics
  QProcess --> W1
  QProcess --> W2
  QDelete --> W1
  QDelete --> W2
  QAnalytics --> W1
  QAnalytics --> W2
```

## Redis read cache

Shared Redis for observation lists, catalog lookups/search, and completed analytics reports. Decorators wrap Mongo repos; writers (API + worker) invalidate via version keys.

```mermaid
flowchart LR
  UC[use cases]
  Dec[Caching repos]
  Redis[(redis)]
  Mongo[(mongo)]

  UC --> Dec
  Dec -->|get or set| Redis
  Dec -->|miss / writes| Mongo
  Dec -->|INCR version on write| Redis
```

## Notes

- Compose services: **auth**, **items**, **items-worker**, **chat**, **ui**, **nginx**, **mongo**, **rabbitmq**, **redis**
- **items** and **items-worker** share the `items` Mongo DB, staged `items_uploads`, Rabbit queues, and Redis
- **items-core** is a shared library (not a runtime service) used by the items API and the worker
- Auth issues JWTs; items and chat verify with the public key; Google OAuth is only on auth
