# Auction Market Analytics

![Dashboard — market analytics for an auction item](docs/screenshots/main.png)

Upload auction dump JSON, build a searchable catalog, chart price observations over time, and generate plain-language market analytics. Includes Google sign-in and a lightweight chat sidecar.

## What you can do

| Use case | Description |
| --- | --- |
| **Upload auction dumps** | Stage auction dump JSON batches; a background worker claims each job, fingerprint-dedupes rows, and upserts catalog + observation data. |
| **Manage batches** | List upload history, watch processing status, and delete batches (worker tears down refs and orphans). |
| **Search the catalog** | Find items by name and open a detail view with observation history. |
| **Chart prices** | Plot asking prices over a date range (Y-axis / from–to filters), with zoom and random-item shortcuts. |
| **Market analytics** | Run or refresh a report for the selected period — typical price, trend, and a short outlook from observation data. |
| **Sign in** | Google OAuth via the auth service; APIs use JWT. |
| **Chat** | Optional realtime chat sidecar for collaboration notes. |

## Architecture

| Service | Role |
| --- | --- |
| **ui** | Vite React SPA |
| **nginx** | Reverse proxy (`:80`) |
| **auth** | Google OAuth + JWT issuance |
| **items** | Items/batches/analytics HTTP API + realtime sockets |
| **items-worker** | Claims and runs batch upload/delete jobs (RabbitMQ) |
| **chat** | Chat HTTP + websockets |
| **mongo** | Replica-set MongoDB (separate DBs per service) |
| **redis** | Observation / catalog / analytics response cache |
| **rabbitmq** | Work queues for batch process & delete |
| **prometheus** | Scrapes app `/metrics` + Mongo/Redis/Rabbit exporters (dev) |
| **grafana** | Provisioned dashboards over Prometheus (dev, host `:3003`) |

Shared libraries: [`packages/items-core`](packages/items-core) (domain + persistence used by **items** / **items-worker**); [`packages/metrics`](packages/metrics) (Prometheus client helpers for all Node services).

Runtime topology: [docs/mermaid-diagramms/main-services.md](docs/mermaid-diagramms/main-services.md) · Observability: [docs/mermaid-diagramms/observability.md](docs/mermaid-diagramms/observability.md)

### Batch pipeline

1. **Upload** — API stages the JSON file and creates a batch with status `pending`, then enqueues work.
2. **Process** — Worker claims the batch, streams rows, fingerprint-dedupes, upserts catalog/auction rows, then marks `completed` or `failed`.
3. **Delete** — API marks the batch `deleting` and enqueues delete work; worker decrements refs, removes orphans, then deletes the batch.

Flows: [process-batch.md](docs/mermaid-diagramms/process-batch.md) · [delete-batch.md](docs/mermaid-diagramms/delete-batch.md) · [list-observations.md](docs/mermaid-diagramms/list-observations.md)

## Repo layout

```
UI/                     Frontend
services/auth           Auth service
services/items          Items API
services/items-worker   Batch worker
services/chat           Chat service
packages/items-core     Shared items domain + persistence + cache
packages/metrics        Shared Prometheus metrics helpers
infra/nginx             Nginx configs
infra/prometheus        Prometheus scrape config
infra/grafana           Grafana provisioning + dashboards
infra/rabbitmq          RabbitMQ image with prometheus plugin
docs/                   Diagrams + screenshots
keys/                   JWT PEMs (gitignored; see below)
```

## Prerequisites

- Docker + Docker Compose
- JWT key pair under `keys/` (not committed):
  - `keys/jwt_private.pem`
  - `keys/jwt_public.pem`
- Google OAuth client ID for **auth** / **ui** (compose / `.env.example`)
- Optional: copy each `services/*/.env.example` → `.env` for local overrides (`.env` files are gitignored)

**Do not commit** `.env`, `*.pem`, or auction dump / fixture JSON. See [Sensitive data](#sensitive-data) below.

### Generate JWT keys

```bash
openssl genrsa -out keys/jwt_private.pem 2048
openssl rsa -in keys/jwt_private.pem -pubout -out keys/jwt_public.pem
```

## Run

From the repo root:

```bash
npm run docker:dev      # docker compose -f docker-compose.dev.yml up --build
# or
npm run docker:prod
```

Open [http://localhost](http://localhost).

### Observability (dev)

With `npm run docker:dev`:

- Grafana: [http://localhost:3003](http://localhost:3003) (local defaults `admin` / `admin`; anonymous Viewer enabled)
- Prometheus: [http://localhost:9090](http://localhost:9090)

Scrape topology and metric inventory: [observability.md](docs/mermaid-diagramms/observability.md).

Stop:

```bash
npm run docker:dev:down
# or
npm run docker:prod:down
```

### Refresh dev `node_modules` volumes (after adding/updating npm deps)

Dev compose bind-mounts source into the containers but keeps each service’s `/app/node_modules` in a **named Docker volume**. That volume outlives `docker compose up --build`, so a newly added package can be in `package.json` while the running container still sees an old `node_modules`.

**When to use:** after installing or upgrading dependencies for any workspace that runs in Docker.

```bash
docker compose -f docker-compose.dev.yml down && \
docker volume ls -q --filter name=auction-market-dev_ | grep node_modules | xargs docker volume rm && \
docker compose -f docker-compose.dev.yml up --build
```

Do **not** use `docker compose down -v` for this — that also removes `mongo_data` and `items_uploads`.

## Auction dump format

Uploads are a JSON array of objects with PascalCase keys:

`Price`, `TimeLeft`, `Time`, `Name`, `Count`, `MinimumBid`, `MinimumIncrement`, `Buyout`, `CurrentBid`.

Catalog identity is **name-only** (`normalizedName`). Monetary fields are copper integers (`1g = 10000` copper). Provide your own dump files locally — do not commit them.

### Wipe after schema change

After a breaking items schema change, clear the items DB and re-upload dumps:

```js
// mongosh against the items database
db.auctionItems.deleteMany({})
db.catalogItems.deleteMany({})
db.batchItems.deleteMany({})
db.batchHistory.deleteMany({})
db.analyticsReports.deleteMany({})
```

Also remove leftover staged upload files for old batches, then upload new-format JSON via batch management.

## Sensitive data

| Path / pattern | Status | Notes |
| --- | --- | --- |
| `keys/*.pem` | **Gitignored** | JWT signing keys — generate locally; never commit. |
| `services/*/.env` | **Gitignored** | Local secrets/overrides; use `.env.example` as a template. |
| `docs/**/*.json`, `*.local.json` | **Gitignored** | Auction dumps — supply your own locally; do not publish. |
| `GOOGLE_CLIENT_ID` in compose / UI fallback | **Committed** | OAuth *client* IDs are public by design; replace with your own Google Cloud OAuth client before production. |
| `docs/screenshots/main.png` | **Committed** | Product UI screenshot for the README. |

Before the first `git push`, confirm `git status` does **not** list any `.pem`, `.env`, or dump/fixture JSON files.

## Disclaimer

This project is an unofficial tool for analyzing auction dump JSON that **you** provide. It is not affiliated with, endorsed by, or associated with any game publisher, game studio, or third-party auction addon. Do not commit dump or fixture JSON containing real market extracts.

## License

MIT — see [LICENSE](LICENSE). Third-party npm dependencies retain their own licenses.

## Diagrams

- [Main services](docs/mermaid-diagramms/main-services.md)
- [Observability (Prometheus + Grafana)](docs/mermaid-diagramms/observability.md)
- [Auth flow](docs/mermaid-diagramms/auth-flow.md)
- [Process batch](docs/mermaid-diagramms/process-batch.md)
- [Delete batch](docs/mermaid-diagramms/delete-batch.md)
- [List observations](docs/mermaid-diagramms/list-observations.md)
