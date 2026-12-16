# RailPulse — Chennai Suburban Train Tracker

**A focused view of Chennai's suburban rail network.**

RailPulse is a Node.js and Express web application with a REST API for looking up Chennai-area suburban EMU and MRTS services. Search local station pairs, inspect a train's reported running status and stop timeline, and view station-based train positions on an interactive map.

<p align="center">
  <img alt="JavaScript ES modules" src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=black">
  <img alt="Node.js 18 or newer" src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white">
  <img alt="MIT license declared in package.json" src="https://img.shields.io/badge/license-MIT-2ea44f">
  <a href="https://github.com/harshiniharsh1011/Train-tracking-status/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/harshiniharsh1011/Train-tracking-status?style=social"></a>
  <a href="https://github.com/harshiniharsh1011/Train-tracking-status/issues"><img alt="GitHub issues" src="https://img.shields.io/github/issues/harshiniharsh1011/Train-tracking-status"></a>
</p>

> **Scope:** Chennai suburban EMU and MRTS services only. This is not a national train tracker and does not cover Chennai Metro (CMRL).

## Table of Contents

1. [Project Header](#1-project-header)
2. [Project Preview](#2-project-preview)
3. [Live Project](#3-live-project)
4. [Project Features](#4-project-features)
5. [Technology Stack](#5-technology-stack)
6. [System Architecture](#6-system-architecture)
7. [API Documentation](#7-api-documentation)
8. [Application Workflow](#8-application-workflow)
9. [Installation and Local Setup](#9-installation-and-local-setup)
10. [Project Structure](#10-project-structure)
11. [Deployment](#11-deployment)
12. [Data Sources and Tracking Accuracy](#12-data-sources-and-tracking-accuracy)
13. [Testing and Reliability](#13-testing-and-reliability)
14. [Known Limitations](#14-known-limitations)
15. [Future Enhancements](#15-future-enhancements)
16. [Contributing](#16-contributing)
17. [License and Author](#17-license-and-author)

## 1. Project Header

RailPulse combines train lookup, route discovery, a map view, and lightweight process monitoring in one Express-hosted application. The same server serves the browser interface, REST endpoints, an SSE telemetry stream, and interactive API documentation.

There is no build-status badge: the repository currently has no checked-in CI workflow. The star and issue badges above link to the project repository; the MIT badge reflects the license field in `package.json` (see [License and Author](#17-license-and-author)).

## 2. Project Preview

There are no application screenshot files in the repository at present. The placeholders below are deliberate; they are not screenshots. Capture the interface locally and replace each placeholder with a committed image path when images are available.

| Preview | Screenshot to capture |
|---|---|
| Main application | **Screenshot pending:** full application with navigation, status panel, and map visible |
| Interactive train map | **Screenshot pending:** a successful train lookup with the route, stop markers, and reported position visible |
| Train search | **Screenshot pending:** Live panel with a train number entered and status/timeline loaded |
| Station autocomplete | **Screenshot pending:** Routes panel showing station suggestions while entering an origin or destination |
| Route search | **Screenshot pending:** Routes panel with station pair and matching suburban services |

For useful screenshots, run the app using [Local Setup](#9-installation-and-local-setup), wait for map tiles and upstream data to load, and use a supported service and station pair. Do not present an error or empty result as a successful tracking example.

## 3. Live Project

The application is deployed on Render. The hosted resources below are available from the live deployment; local URLs become available after starting the server.

| Resource | Link |
|---|---|
| Live Application | [Train Tracking Status](https://train-tracking-status.onrender.com/) |
| Backend API | [API base](https://train-tracking-status.onrender.com/api) |
| Swagger Documentation | [Swagger UI](https://train-tracking-status.onrender.com/api-docs) |
| OpenAPI Specification | [`docs/openapi.json`](docs/openapi.json); [hosted JSON](https://train-tracking-status.onrender.com/openapi.json) |
| Health Check | [API health](https://train-tracking-status.onrender.com/api/health) |

The local links elsewhere in this README require the application to be running on port `3000`.

## 4. Project Features

- **Chennai suburban train status:** Look up supported 4- or 5-digit suburban train numbers. The API returns upstream running-status information such as delay/status text, next stop, stop timeline, and a position resolved from the reported status and known station coordinates.
- **Station autocomplete:** The Routes form queries a local station catalog as the user types. Results are filtered to the Chennai suburban service area; the input updates after a short debounce.
- **Station-to-station search:** Search for suburban trains between two allowed station codes. The next 12 hours are calculated in India Standard Time and the soonest service is highlighted. An estimated one-way fare appears separately as soon as both stations are selected; confirm estimates with the railway before travel. Results can be filtered by running day and sorted by departure, duration, or train number. Selecting a result starts a train status lookup.
- **Interactive map:** MapLibre GL JS renders the route, station dots and labels, passed/upcoming segments, and a train marker when coordinates can be resolved. Controls support refresh, focus, route recentering, and 2D/3D pitch.
- **Automatic status refresh:** The Live panel can poll the selected train every 30 seconds. A manual “Refresh Live” requests a fresh status response rather than using the short status cache.
- **Search history:** Recent train and route lookups can be replayed or cleared. History is held in server memory and is limited to 50 entries per running process.
- **Activity and worker monitor:** The Monitor panel displays connected SSE clients, process-local search counts, worker heartbeat ticks, popular train lookups, and recent activity.
- **Responsive interface:** The CSS switches to a vertically arranged sidebar/map layout at narrower viewport widths. It is a responsive layout, though not a separately tested native mobile application.

The `/api/stream` SSE connection streams **monitoring stats and activity**, not train-position updates. Train status is refreshed by browser requests to `/api/live/:number`.

## 5. Technology Stack

| Group | Technology | Use in RailPulse |
|---|---|---|
| Backend | Node.js 18+ (ES modules) | Runtime; native `fetch` is used for upstream requests |
| Backend | Express 4 | Static frontend hosting, JSON API routes, and SSE |
| Backend | `cors` | Express CORS middleware (currently enabled without an origin restriction) |
| Frontend | HTML, CSS, browser JavaScript | Single-page interface; no frontend build step or framework dependency |
| Maps and visualization | MapLibre GL JS 4.7.1 | WebGL map, GeoJSON layers, train marker, and map controls; loaded from unpkg CDN |
| Maps and visualization | OpenFreeMap Liberty style | External map style and tiles; no map API key is configured |
| Data sources | Public eRail pages/endpoints | Train details, route search, and running-status source |
| API documentation | OpenAPI 3.0.3 | Specification at `docs/openapi.json` |
| API documentation | `swagger-ui-express` 5 | Serves the interactive documentation at `/api-docs` |
| Testing | Node.js built-in `node:test` and `node:assert/strict` | Automated service and route-selection tests |
| Development tools | npm | `start`, `dev` (`node --watch`), and `test` scripts |

`package.json` lists `cors`, `express`, and `swagger-ui-express` as runtime dependencies. MapLibre, its stylesheet, OpenFreeMap tiles, and Inter font assets are loaded externally by the browser and are not npm dependencies.

## 6. System Architecture

```mermaid
flowchart LR
    Person["User / API consumer"] --> Browser["Browser UI<br/>public/"]
    Browser -->|"REST requests"| Express["Express server<br/>static UI + API"]
    Browser -->|"EventSource"| SSE["SSE telemetry<br/>/api/stream"]
    Express --> Routes["API route handlers"]
    Routes --> Services["Service layer<br/>cache, station data,<br/>history, worker stats"]
    Services -->|"Train and route requests"| ERail["Public eRail endpoints"]
    ERail -->|"HTML data"| Services
    Services -->|"JSON responses"| Routes
    Routes -->|"REST responses"| Browser
    Browser --> MapLibre["MapLibre GL JS"]
    MapLibre -->|"Style and map tiles"| Tiles["OpenFreeMap"]
    Services -->|"stats / activity events"| SSE
    SSE -->|"SSE events"| Browser
```

### Component responsibilities

- **Browser UI (`public/`):** Provides the Live, Routes, History, and Monitor panels. It calls the same-origin API, uses EventSource for telemetry, and renders map layers in MapLibre.
- **Express server (`server.js`):** Serves static assets, mounts API routes and Swagger UI, loads the OpenAPI JSON, starts the background worker, and maps service errors to HTTP responses.
- **Service layer (`services/`):** Fetches and parses eRail content, filters suburban train records and allowed station pairs, resolves station coordinates, keeps in-memory search history, and publishes monitor state.
- **eRail:** External source for train details, corridor results, and running status. The service parses returned HTML/text; it is not an official RailPulse data feed.
- **Map services:** The browser loads the OpenFreeMap style/tiles directly. The server sends station/route coordinates to the browser as part of API results.

## 7. API Documentation

All routes below are registered in [`server.js`](server.js) and described in [`docs/openapi.json`](docs/openapi.json). The server also exposes the same specification at `/openapi.json` and Swagger UI at `/api-docs`.

### Endpoint index

| Group | Method | Endpoint | Purpose |
|---|---|---|---|
| Health and monitoring | `GET` | `/api/health` | Server status, process stats, and timestamp |
| Health and monitoring | `GET` | `/api/stats` | Current monitor snapshot |
| Health and monitoring | `GET` | `/api/stream` | SSE stream of stats and activity events |
| API documentation | `GET` | `/openapi.json` | Raw OpenAPI 3.0.3 document |
| API documentation | `GET` | `/api-docs` | Interactive Swagger UI |
| Train tracking | `GET` | `/api/live/:number` | Running status for a supported suburban train |
| Train tracking | `GET` | `/api/train/:number` | Train details and schedule summary |
| Route search | `GET` | `/api/between?from=MSB&to=CGL` | Suburban services between allowed station codes |
| Station information | `GET` | `/api/stations?q=MSB&limit=12` | Chennai suburban station autocomplete |
| Search history | `GET` | `/api/history?limit=25` | Most recent in-memory searches |
| Search history | `DELETE` | `/api/history` | Clear in-memory search history |

### Shared error format

Errors from asynchronous train and route operations are returned as JSON:

```json
{
  "success": false,
  "error": "Human-readable error message",
  "code": "NOT_FOUND"
}
```

The exact message and code depend on the failure. Missing `from`/`to` parameters on `/api/between` return HTTP `400` with `success: false` and an `error`, but without a `code`.

### Health and monitoring

#### `GET /api/health`

Returns `ok`, a status message, process statistics, and the current ISO timestamp. No parameters. Success: `200`.

```http
GET http://localhost:3000/api/health
```

The top-level fields below are returned by the route; the stats change as the process runs:

```json
{
  "ok": true,
  "message": "Chennai suburban train status API is running",
  "stats": {
    "activeUsers": 0,
    "totalSearches": 0,
    "workerStatus": "running",
    "workerTicks": 0,
    "workerIntervalMs": 15000,
    "lastWorkerRun": "<ISO-8601 timestamp>",
    "uptimeSec": 0,
    "topTrains": [],
    "recentActivity": []
  },
  "time": "<ISO-8601 timestamp>"
}
```

Values in angle brackets indicate dynamic values, not literal server output. A `200` health response indicates the Express route is responding; it does not verify eRail availability.

#### `GET /api/stats`

Returns the current monitoring snapshot. No parameters. Success: `200`.

```http
GET http://localhost:3000/api/stats
```

```json
{
  "success": true,
  "data": {
    "activeUsers": 0,
    "totalSearches": 0,
    "workerStatus": "running",
    "workerTicks": 0,
    "workerIntervalMs": 15000,
    "lastWorkerRun": "<ISO-8601 timestamp>",
    "uptimeSec": 0,
    "topTrains": [],
    "recentActivity": []
  }
}
```

The values above show the initialized/empty shape. Counts and activity are process-local and change at runtime.

#### `GET /api/stream`

Opens an SSE connection with content type `text/event-stream`. No parameters. On connect, the server sends a `stats` event; later `stats` events are broadcast on worker ticks and client changes, and `activity` events are broadcast for recorded searches.

```http
GET http://localhost:3000/api/stream
Accept: text/event-stream
```

Example event frame shape (the timestamp and values vary):

```text
event: stats
data: {"activeUsers":1,"totalSearches":0,"workerStatus":"running","workerTicks":0,"workerIntervalMs":15000,"lastWorkerRun":"<ISO-8601 timestamp>","uptimeSec":1,"topTrains":[],"recentActivity":[]}
```

The endpoint normally returns `200` and keeps the connection open. Browser `EventSource` automatically reconnects after a dropped connection. It does not stream train-position data.

### Train tracking

#### `GET /api/live/:number`

Fetches running status and stop details for a supported Chennai suburban train. `number` is required and must identify a supported service.

| Parameter | Location | Required | Details |
|---|---|---:|---|
| `number` | Path | Yes | Train number, usually 4 or 5 digits |
| `from` | Query | No | Optional boarding station code; otherwise derived from train details when available |
| `fresh` | Query | No | `1` or `true` bypasses the 30-second live-status cache |
| `silent` | Query | No | `1` skips search history and activity logging; used by background UI refresh |

```http
GET http://localhost:3000/api/live/40509?from=MSB
```

The field values below are from the repository's OpenAPI example; live values depend on eRail and can differ:

```json
{
  "success": true,
  "data": {
    "trainNumber": "40509",
    "trainName": "MSB-CGL SUB LOCAL",
    "type": "Suburban",
    "delayStatus": "On time",
    "progressPercent": 25,
    "livePosition": {
      "lat": 13.0965,
      "lng": 80.2923,
      "label": "Departed from Chennai Beach(MSB)",
      "stopIndex": 0,
      "isIntermediate": true
    }
  }
}
```

The full response also contains the available origin/destination, running days, status text, next stop, stop timeline, source URL, and cache indicator. Some fields can be `null` or absent when upstream data does not provide them.

| HTTP status | Meaning |
|---|---|
| `200` | Status retrieved |
| `404` | Unsupported train or status unavailable |
| `502` | Upstream request or processing failure |

#### `GET /api/train/:number`

Returns parsed train details and schedule fields for a supported suburban service. `number` is required; there are no query parameters.

```http
GET http://localhost:3000/api/train/40509
```

```json
{
  "success": true,
  "data": {
    "number": "40509",
    "name": "MSB-CGL SUB LOCAL",
    "type": "Suburban"
  }
}
```

The response's `data` contains additional parsed schedule and endpoint fields when available.

| HTTP status | Meaning |
|---|---|
| `200` | Train details retrieved |
| `404` | Train not found or not a supported Chennai suburban service |
| `502` | Upstream request failure |

### Route search

#### `GET /api/between`

Finds trains between two allowed Chennai suburban station codes. Both query parameters are required. The implementation validates the station codes against its local area allowlist; it does not validate that every pair is a direct connected corridor.

| Parameter | Location | Required | Example |
|---|---|---:|---|
| `from` | Query | Yes | `MSB` |
| `to` | Query | Yes | `CGL` |

```http
GET http://localhost:3000/api/between?from=MSB&to=CGL
```

Response shape from the OpenAPI example:

```json
{
  "success": true,
  "data": {
    "from": "MSB",
    "to": "CGL",
    "count": 1,
    "trains": [
      {
        "number": "40509",
        "name": "MSB-CGL SUB LOCAL",
        "type": "Suburban"
      }
    ]
  }
}
```

The service returns matching records classified as `Suburban`; a valid station pair can return zero matches.

| HTTP status | Meaning |
|---|---|
| `200` | Search completed |
| `400` | Missing parameter or station code outside the supported area |
| `502` | Upstream request failure |

### Station information

#### `GET /api/stations`

Searches the local station catalog for station code, name, or state matches. Only stations in the configured Chennai suburban service area are returned. Both parameters are optional.

| Parameter | Location | Required | Default |
|---|---|---:|---:|
| `q` | Query | No | Empty query returns the first matching catalog entries |
| `limit` | Query | No | `12` |

```http
GET http://localhost:3000/api/stations?q=MSB&limit=12
```

Example station data uses the coordinates defined in `services/stations.js`:

```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "code": "MSB",
      "name": "Chennai Beach",
      "state": "Tamil Nadu",
      "lat": 13.0965,
      "lng": 80.2923
    }
  ]
}
```

Success: `200`. The result is a local lookup and does not require the eRail service.

### Search history

#### `GET /api/history`

Returns recent searches from the current server process. `limit` is optional and defaults to `25`; the UI requests up to `50`.

```http
GET http://localhost:3000/api/history?limit=25
```

On a new process before a search, the response is:

```json
{
  "success": true,
  "source": "memory",
  "items": []
}
```

Each recorded item includes an ID, kind (`live` or `between`), query, title, metadata, and creation timestamp. Success: `200`; an unexpected service error is returned as `502`.

#### `DELETE /api/history`

Clears the current process's search history. No parameters.

```http
DELETE http://localhost:3000/api/history
```

```json
{
  "success": true,
  "cleared": true
}
```

Success: `200`; an unexpected service error is returned as `502`.

### Swagger and OpenAPI

Start the app, then open `http://localhost:3000/api-docs`. The JSON document is available at `http://localhost:3000/openapi.json` or directly in [`docs/openapi.json`](docs/openapi.json). The specification is maintained alongside the routes; consult the implementation for any behavior not represented in an OpenAPI example.

```http
GET http://localhost:3000/api-docs
GET http://localhost:3000/openapi.json
```

The first request serves the Swagger UI page and its assets; the second returns the OpenAPI JSON document. Both are available when the server is running.

## 8. Application Workflow

1. The browser loads the static app from Express. On startup, the UI opens a stats request and SSE connection and attempts a default status lookup for train `40509`.
2. The user can enter a train number or choose origin and destination station codes. Station suggestions come from `/api/stations`.
3. The frontend calls `/api/live/:number` or `/api/between?from=...&to=...`.
4. Express invokes the relevant service. Train details and status are fetched from eRail when needed, parsed, and cached for a short period; route results are filtered to suburban services.
5. The frontend renders the result in the timeline and, when coordinates are available, draws the stops and train marker on the map.
6. The Live panel can poll status every 30 seconds or request an explicit fresh result. Monitor stats/activity arrive separately over SSE.

```mermaid
flowchart TD
    Open["Open RailPulse"] --> Load["Load browser UI, stats, and SSE monitor"]
    Load --> Default["Attempt initial lookup for 40509"]
    Default --> LiveReq["GET /api/live/:number"]
    Load --> Choice{"Choose an action"}
    Choice -->|"Search train"| LiveReq
    Choice -->|"Search stations"| Suggestions["GET /api/stations"]
    Suggestions --> RouteReq["GET /api/between?from=...&to=..."]
    RouteReq --> RouteResult["Show matching suburban services"]
    RouteResult --> Pick["Select a train to track"]
    Pick --> LiveReq
    LiveReq --> Service["Express calls train service"]
    Service --> Source["Fetch and parse eRail data"]
    Source --> Service
    Service --> Render["Return JSON status and stop data"]
    Render --> UI["Render timeline and available map coordinates"]
    UI --> Poll["Optional 30-second status polling"]
    Poll --> LiveReq
    Monitor["SSE stats/activity events"] --> Load
```

The map uses station and route coordinates; it is not a live GPS feed. SSE telemetry does not replace the status request/polling flow.

## 9. Installation and Local Setup

### Prerequisites

- Node.js **18 or newer** and npm.
- Git.
- Internet access for eRail data and browser-loaded map assets.

### Windows PowerShell

The commands below use the repository's `package-lock.json`, npm scripts, and Node engine requirement:

```powershell
git clone https://github.com/harshiniharsh1011/Train-tracking-status.git
Set-Location Train-tracking-status
npm ci
npm test
npm start
```

Open the following in a browser:

- Web application: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/openapi.json`
- Health: `http://localhost:3000/api/health`

For development auto-restart, stop the running server and run:

```powershell
npm run dev
```

No `.env` file or API key is required by the current code. The optional server settings are:

```powershell
$env:PORT = "8080"
$env:WORKER_INTERVAL_MS = "15000"
npm start
```

`PORT` defaults to `3000`. `WORKER_INTERVAL_MS` defaults to `15000` milliseconds and is clamped to at least `5000` milliseconds. Set environment variables in the same PowerShell session before starting the process.

## 10. Project Structure

```text
.
├── .gitignore
├── README.md
├── package-lock.json
├── package.json
├── server.js
├── docs/
│   └── openapi.json
├── public/
│   ├── app.js
│   ├── index.html
│   └── style.css
├── services/
│   ├── erail.js
│   ├── history.js
│   ├── stations.js
│   ├── suburban.js
│   └── workers.js
└── tests/
    └── suburban.test.js
```

| Path | Responsibility |
|---|---|
| `server.js` | Express app, API routes, static hosting, error responses, Swagger UI, and worker startup |
| `services/erail.js` | eRail fetch/parse logic, in-memory TTL cache, and train-position coordinate resolution |
| `services/stations.js` | Station catalog, autocomplete search, and station-coordinate lookup |
| `services/suburban.js` | Chennai suburban station allowlist, route labels, and suburban service classification |
| `services/history.js` | Process-memory history with deduplication and a 50-entry cap |
| `services/workers.js` | SSE clients, process-local monitor statistics, activity events, and heartbeat timer |
| `public/` | Browser UI, styles, MapLibre map, API calls, and SSE client |
| `docs/openapi.json` | OpenAPI 3.0.3 document used by Swagger UI |
| `tests/suburban.test.js` | Focused tests for local routes, suburban filtering, and station autocomplete |
| `package.json` / `package-lock.json` | Runtime engines, scripts, dependency declarations, and lockfile |

`node_modules/` is generated by npm installation and is not part of the tracked project tree.

## 11. Deployment

The application is publicly available at [train-tracking-status.onrender.com](https://train-tracking-status.onrender.com/). Hosting configuration, container definitions, and CI/CD workflows are not included in this repository. There is no separate frontend build: a single Node.js process serves both `public/` and the API.

For a Node-capable host, the repository's runtime entry point is `npm start`. Configure the host to provide a port through `PORT`; the server binds to that value or `3000` by default. `WORKER_INTERVAL_MS` optionally adjusts the process heartbeat interval.

### Deployment considerations

- The running process needs outbound access to the public eRail endpoints and clients need access to the OpenFreeMap assets and browser CDN resources.
- The app uses process-local caches, history, worker counts, and SSE client state. These reset on restart and are not shared across multiple instances.
- A reverse proxy must support long-lived SSE responses. The server sets SSE headers including `X-Accel-Buffering: no`, but proxy behavior still needs deployment-specific verification.
- CORS is currently enabled broadly. Review origin policy and operational protections before exposing a production API.
- Deployment-specific environment secrets, a persistent database, and external monitoring setup are not documented here.

## 12. Data Sources and Tracking Accuracy

- **Train data:** `services/erail.js` requests public eRail train-detail/route data from `erail.in` and parses the returned text. Running status is fetched from eRail's train-running-status page and parsed from its HTML. There is no official RailPulse data feed or API key configured.
- **Service filtering:** Train results are normalized and filtered to `Suburban`. Route searches accept pairs of codes from the Chennai suburban station allowlist; they are not a complete timetable or graph-based routing engine.
- **Coordinates:** Known station coordinates come from the local catalog in `services/stations.js`. Missing intermediate stop coordinates may be linearly interpolated between known stops.
- **Train position:** The service first attempts to resolve a reported live/intermediate status row to a known station. Where details permit, it estimates a coordinate between neighboring stations using next-stop distance. Otherwise it falls back to a passed/current/first stop coordinate. This is a station/status-derived representation, **not GPS telemetry**.
- **Map rendering:** MapLibre displays the returned coordinates and interpolates marker animation visually between refreshes. Smooth animation does not imply a higher-accuracy location.
- **Freshness:** Train details are cached for 10 minutes, route results for 5 minutes, and live status for 30 seconds. `fresh=1` or `fresh=true` bypasses the live-status cache, not the train-details or route caches.

External source changes, stale values, incomplete route metadata, and unavailable eRail responses can affect results. Confirm travel-critical details through official railway channels.

## 13. Testing and Reliability

- **Framework:** Node's built-in test runner (`node --test`) and strict assertions.
- **Command:** Run `npm test` from the repository root.
- **Coverage in the checked-in test file:** Chennai suburban route definitions/type normalization; acceptance of a local suburban train and rejection of an out-of-area train; suburban-only route results and unsupported route rejection; and autocomplete limited to local suburban stations.
- **Not covered by the existing tests:** Express endpoint integration, real eRail availability/content changes, browser interactions, map rendering, SSE reconnection, and deployment behavior.
- **Reliability model:** The service uses in-memory TTL caching and a periodic worker heartbeat. Neither is durable or shared across server processes. External train requests can fail, in which case applicable endpoints return an error rather than providing a guaranteed live result.

Test results are not claimed here; run the command above in the target environment to verify its current result.

## 14. Known Limitations

- **External data availability:** eRail is an external dependency, and its content/markup can change or be temporarily unavailable.
- **Position accuracy:** Coordinates are station-based, inferred, or interpolated as described above; they are not GPS-level train positions.
- **Route validation:** The route endpoint validates station membership, not timetable connectivity or all possible transfers. It returns matching direct service records and may return no results for a valid pair.
- **History persistence:** Search history is volatile process memory, capped at 50 entries, and cleared by restart or `DELETE /api/history`.
- **Real-time updates:** Train positions are fetched by HTTP polling, not pushed through SSE. Auto-refresh is a browser-side 30-second interval and only runs while the Live panel is active.
- **Monitoring scope:** Worker/search/user statistics are process-local counters; “active users” counts open SSE clients, not authenticated people or unique visitors.
- **Deployment readiness:** No hosted environment, automated CI, persistent store, or production observability configuration is included. Broad CORS and single-process state need review for a public multi-instance deployment.
- **Service scope:** National services, routes outside the configured Chennai suburban area, and Chennai Metro (CMRL) are outside this project's supported scope.
- **Screenshots and license file:** No screenshots are checked in, and although `package.json` declares MIT, a top-level `LICENSE` file is absent from the tracked tree.

## 15. Future Enhancements

The following are **possible future work**, not current capabilities:

- Integrate a more reliable or official live train information source.
- Improve train-position estimation and make uncertainty explicit in the UI.
- Add arrival-time predictions with a documented methodology.
- Surface platform information where a reliable source provides it.
- Add service disruption notifications.
- Refine small-screen usability and test accessibility across devices.
- Expand automated API, browser, SSE, and failure-mode tests.
- Evaluate additional railway information integrations.
- Consider durable shared storage and operational monitoring for a multi-instance deployment.

## 16. Contributing

Contributions that improve accuracy, usability, documentation, or tests are welcome.

1. Fork the repository on GitHub.
2. Clone your fork and install dependencies:

   ```powershell
   git clone https://github.com/<your-account>/Train-tracking-status.git
   Set-Location Train-tracking-status
   npm ci
   ```

3. Create a focused branch:

   ```powershell
   git switch -c docs-or-feature/short-description
   ```

4. Make a change consistent with the project scope and run the relevant checks:

   ```powershell
   npm test
   ```

5. Commit your changes and push the branch:

   ```powershell
   git add .
   git commit -m "Describe the change"
   git push -u origin docs-or-feature/short-description
   ```

6. Open a pull request against the upstream repository and explain the change, validation, and any upstream-data assumptions.

## 17. License and Author

- **License:** `package.json` declares **MIT**. A top-level `LICENSE` file is not present in the tracked project files; add or confirm the license text in the repository before relying on the badge as a complete license notice.
- **Project profile:** [harshiniharsh1011](https://github.com/harshiniharsh1011)
- **Repository:** [harshiniharsh1011/Train-tracking-status](https://github.com/harshiniharsh1011/Train-tracking-status)
