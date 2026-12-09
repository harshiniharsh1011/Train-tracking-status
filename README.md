# RailPulse — Chennai Suburban Train Tracker

A **Node.js + Express** web application and REST API focused exclusively on Chennai-area suburban EMU and MRTS services. Search the supported local corridors, track a suburban train live, view its route on an interactive map, and monitor live app activity.

[OpenAPI specification](docs/openapi.json) · [Swagger UI](http://localhost:3000/api-docs) (after starting the app)

---

## Features

- **Live Suburban Tracking:** Track supported 4- or 5-digit Chennai suburban train numbers to see running status, delay, next stop, and a station-by-station timeline.
- **Interactive 3D/2D Map:** Powered by open-source **MapLibre GL JS** and **OpenFreeMap** tiles (no API key required). Displays completed vs. upcoming track segments, station labels, and a custom canvas train marker anchored at the exact reported live position that smoothly glides along the route on updates.
- **Supported Local Routes:** Search between Chennai suburban-area stations, including Chennai Beach–Chengalpattu, Central/Egmore–Arakkonam/Tiruttani, and Beach–Velachery (MRTS). Results include `Suburban` trains only.
- **Chennai Station Search:** Autocomplete is limited to stations in the supported local service area.
- **Search History:** In-memory session history with automatic deduplication, one-click replay, and clear-all support.
- **Live Network Monitor:** Real-time active users, total searches, background worker ticks, trending trains, and recent activity streamed over **Server-Sent Events (`/api/stream`)**.
- **Interactive Swagger API Docs:** Built-in OpenAPI 3.0.3 documentation at `/api-docs` and raw spec at `/openapi.json`.

---

## Tech Stack & Dependencies

| Layer | Technology / Package | Purpose |
|-------|----------------------|---------|
| Runtime | **Node.js** (`>= 18`, ES Modules) | Backend server & native `fetch` |
| Web Framework | **Express** (`^4.21.2`) | REST APIs, static frontend hosting, SSE |
| Middleware | **cors** (`^2.8.5`) | Cross-origin API access for web/mobile clients |
| API Docs | **swagger-ui-express** | Interactive Swagger UI at `/api-docs` |
| Maps (Frontend) | **MapLibre GL JS** (`4.7.1`) + **OpenFreeMap** | Open-source 3D/2D interactive map (no API key) |
| Data Source | Public **eRail** endpoints (`erail.in`) | Chennai suburban running status and schedules |
| Real-Time | **Server-Sent Events (`EventSource`)** | Live users & background worker telemetry |

---

## Getting Started

### Prerequisites
- **Node.js 18+** installed ([nodejs.org](https://nodejs.org))

### Installation & Run

```bash
# 1. Clone the repository
git clone https://github.com/harshiniharsh1011/Train-tracking-status.git
cd Train-tracking-status

# 2. Install dependencies
npm install

# 3. Start the server
npm start
```

For development with auto-restart on file changes:
```bash
npm run dev
```

Run the tests with `npm test`.

By default the server runs on **port `3000`**. To use another port in PowerShell:

```powershell
$env:PORT = 8080
npm start
```

### Open in Browser
- **Web App UI:** `http://localhost:3000`
- **[Swagger UI (interactive API docs)](http://localhost:3000/api-docs):** `http://localhost:3000/api-docs`
- **OpenAPI Spec JSON:** `http://localhost:3000/openapi.json`

When deployed, append `/api-docs` to the app's base URL to open Swagger UI, or `/openapi.json` to retrieve the raw OpenAPI document.

---

## How to Use

### Using the Web UI
1. **Live Tab:** Enter a supported suburban train number (for example, `40509`) or choose a local service chip. Filter stops by `All`, `Passed`, or `Upcoming`, toggle **Auto 30s** refresh, or use the map buttons.
2. **Routes Tab:** Search between local stations such as `MSB` → `CGL`, `MAS` → `TRT`, `MS` → `AJJ`, or `MAS` → `VLCY`. Click a result to track it live.
3. **History Tab:** View recent searches and click any entry to re-run it, or click **Clear all**.
4. **Monitor Tab:** View real-time connected users, worker ticks, trending trains, and recent activity.

### Using the HTTP APIs in Your Own App

The APIs are restricted to Chennai suburban services. Unsupported national or non-Chennai train numbers are rejected, and `/api/between` accepts station pairs within the Chennai suburban service area. Use station codes such as `MSB` (Chennai Beach), `CGL` (Chengalpattu), `MAS`/`MASS` (Chennai Central), `MS` (Egmore), `AJJ` (Arakkonam), `TRT` (Tiruttani), and `VLCY` (Velachery). Matching trains are returned with `type: "Suburban"`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check & worker stats |
| `GET` | `/api/live/:number` | Live running status for supported suburban trains |
| `GET` | `/api/train/:number` | Supported suburban train details and schedule |
| `GET` | `/api/between?from=MSB&to=CGL` | Suburban services on a supported corridor |
| `GET` | `/api/stations?q=MSB&limit=12` | Chennai suburban station autocomplete |
| `GET` | `/api/history?limit=25` | Recent in-memory search history |
| `DELETE` | `/api/history` | Clear search history |
| `GET` | `/api/stats` | Live users, worker ticks, trending trains |
| `GET` | `/api/stream` | Server-Sent Events stream for live telemetry |

#### Example `fetch` Call
```js
const res = await fetch("http://localhost:3000/api/live/40509");
const { success, data } = await res.json();
console.log(data.trainName, data.delayStatus, data.livePosition);
```

---

## Project Structure

```text
├── server.js            # Express server, routes, SSE, Swagger UI mount
├── package.json         # Scripts and dependencies
├── docs/
│   └── openapi.json     # OpenAPI 3.0.3 specification
├── services/
│   ├── erail.js         # eRail fetcher, parser, TTL cache & live position resolver
│   ├── stations.js      # Station autocomplete and coordinates for supported routes
│   ├── suburban.js      # Chennai suburban EMU/MRTS route matching
│   ├── history.js       # In-memory search history with deduplication
│   └── workers.js       # SSE live users hub & background worker loop
├── tests/
│   └── suburban.test.js # Chennai suburban type and route tests
└── public/
    ├── index.html       # Sidebar shell & MapLibre GL container
    ├── style.css        # Light transit UI styles
    └── app.js           # Frontend logic, map layers, filters & SSE client
```

---

## Disclaimer

- This project covers Chennai-area suburban EMU/MRTS services only. It does not provide national train tracking or Chennai Metro (CMRL) services.
- Live running data is sourced from public eRail pages and may occasionally be delayed or incomplete. Confirm time-sensitive travel details through official railway channels.
