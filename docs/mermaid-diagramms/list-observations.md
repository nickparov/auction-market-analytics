# List observations

`GET /v1/items/:catalogItemId` — auth required. Returns auction observations for one catalog item, used by the Dashboard chart. Reads go through Redis-backed caching repos, then Mongo on miss.

Example:

```http
GET /v1/items/a1a158c1-d7ec-4766-81e8-358b7797020d?offset=0&limit=100
```

## Request → response flow

```mermaid
flowchart TD
  client[UI Dashboard chart]
  nginx[nginx]
  route["GET /v1/items/:id"]
  ctrl[ListObservationsController]
  uc[ListObservationsUseCase]
  catalog[CachingCatalogItemRepo.findById]
  auction[CachingAuctionItemRepo.listByCatalogItem]
  redis[(redis)]
  mongo[(mongo)]

  client -->|"offset limit from? to?"| nginx --> route
  route --> ctrl
  ctrl -->|"catalogItemId + pagination + dates"| uc
  uc --> catalog
  catalog -->|hit| redis
  catalog -->|miss| mongo
  catalog -->|missing item| notFound[404 NotFound]
  catalog -->|ok| auction
  auction -->|hit| redis
  auction -->|miss then set| mongo
  mongo -->|"sort Time desc skip/limit"| uc
  uc -->|"items + pagination.hasMore"| client
```

## Cache keys (observations)

| Key | Role |
| --- | --- |
| `observations:ver:{catalogItemId}` | Version bumped on auction writes |
| `observations:list:{ver}:{catalogItemId}:{from}:{to}:{offset}:{limit}` | Cached page (5m TTL) |

Catalog lookups use `catalog:id:{id}` (and search uses a versioned `catalog:search:…` key). Batch process/delete bump versions so subsequent list/search misses Mongo-fresh data.

## Input (query + path)

| Source | Name | Type | Notes |
| --- | --- | --- | --- |
| path | `id` | string UUID | Catalog item id (`catalogItemId`) |
| query | `offset` | number | Default `0` |
| query | `limit` | number | Default `10`, max `500` (UI uses `100`) |
| query | `from` | ISO string optional | Parsed to `Date`; filters dump **`Time`** (Unix seconds) |
| query | `to` | ISO string optional | Parsed to `Date`; filters dump **`Time`** (Unix seconds) |

Controller: `services/items/.../ListObservationsController.ts`  
Use case: `services/items/.../ListObservationsUseCase.ts`  
Cache: `packages/items-core/.../CachingAuctionItemRepo.ts`, `CachingCatalogItemRepo.ts`

## Output (JSON)

```json
{
  "items": [
    {
      "id": "auction-observation-uuid",
      "createdAt": "2026-12-06T00:00:00.000Z",
      "Price": 28500,
      "TimeLeft": 3,
      "Time": 1695054210,
      "Name": "…",
      "Count": 1,
      "MinimumBid": 28500,
      "MinimumIncrement": 0,
      "Buyout": 30000,
      "CurrentBid": 0
    }
  ],
  "pagination": {
    "offset": 0,
    "limit": 100,
    "hasMore": true
  }
}
```

- Each item = Mongo `AuctionItem` fields spread onto `{ id, createdAt }`
- `Price` / bid / buyout values are **copper integers** (1g = 10000 copper)
- `Time` is dump Unix **seconds** (listing time), not `createdAt`
- `hasMore` is true when the page returned exactly `limit` rows (no separate count query)

## How date filtering works

```mermaid
flowchart TD
  mode{UI All toggle}
  allDates[All: no from/to]
  ranged[Ranged: from and/or to ISO]
  pages[fetchAllPages offset += page size]
  mongoFilter["filter: catalogItemId"]
  timeBounds["optional Time $gte / $lte as Unix seconds"]
  sort["sort Time -1, _id -1"]

  mode -->|All active| allDates --> pages --> mongoFilter
  mode -->|dates picked or chart brush| ranged --> pages --> mongoFilter
  mongoFilter --> timeBounds --> sort
```

Mongo converts ISO `from`/`to` with `Math.floor(date.getTime() / 1000)` and applies them to the numeric `Time` field (index `{ catalogItemId, Time, _id }`).

Important distinction:

| Field | Meaning | Used for |
| --- | --- | --- |
| `createdAt` | When the observation was upserted into Mongo | Ingest metadata only |
| `Time` | Auction dump listing timestamp (Unix seconds) | Chart **X-axis**, API `from` / `to`, analytics period load |

So “All” means “all observations for this catalog item.” A custom range means “observations whose dump `Time` falls in `[from, to]`.”

## UI chart approach

```mermaid
flowchart LR
  select[selected catalog item]
  fetch[listObservations]
  obs[observations state]
  chart["AuctionChart ECharts"]
  brush["brush lineX / toolbox dataZoom"]
  pickers[From To DateTimePickers]
  xAxis["X = Time * 1000 ms"]
  yAxis["Y = selected numeric field"]
  money["monetary fields → decimal gold"]
  label["ticks/tooltip → Ng Ns Nc"]

  select --> fetch --> obs --> chart
  chart --> xAxis
  chart --> yAxis
  yAxis --> money --> label
  brush -->|"onRangeSelect fromMs toMs"| pickers
  pickers -->|"set from/to exit All"| fetch
```

### Fetch modes ([`useAuctionChartData.ts`](../../UI/src/pages/dashboard/chart/hooks/useAuctionChartData.ts))

1. **All** — `fetchAllPages` calls `GET /v1/items/:id?offset=&limit=100` (no `from`/`to`) until `hasMore` is false; progress label updates as pages arrive.
2. **Ranged** — same `fetchAllPages` walk, with `from` / `to` ISO from MUI `DateTimePicker`s and/or chart range select. **All** clears bounds and reloads full history.

### Display ([`AuctionChart.tsx`](../../UI/src/pages/dashboard/chart/components/AuctionChart.tsx))

- Apache ECharts line series; points sorted by `Time` ascending
- Drag **lineX brush** (or toolbox dataZoom) on the chart → `onRangeSelect` → updates From/To → refetch
- Slider / inside dataZoom are for local zoom; only absolute range selections update API bounds
- Monetary Y fields (`Price`, `MinimumBid`, `MinimumIncrement`, `Buyout`, `CurrentBid`): plot `price / 10000` (decimal gold); format as `goldg silvers copperc`
- Non-money fields (`Time`, `TimeLeft`, `Count`): raw numbers

### Related entry points

- Welcome / **Random** button → `GET /v1/items/random` then list observations for that catalog id
- Item search → `POST /v1/items/search` then list observations for the picked id
  - Search normalizes the query and matches **substring** on `normalizedName` (`searchByNormalizedSubstring`, escaped Mongo `$regex` without `^`)
  - Uses `CachingCatalogItemRepo` / versioned `catalog:search:…` keys
