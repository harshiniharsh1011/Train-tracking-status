# RailPulse — Indian Railways Live Train Tracker

A lightweight **Node.js + Express** web application and REST API for tracking Indian Railways live running status, finding direct trains between stations, exploring station routes on an interactive 3D/2D map, and monitoring live users and background worker telemetry.

[OpenAPI specification](docs/openapi.json) · [Swagger UI](http://localhost:3000/api-docs) (after starting the app)

---

## Features

- **Live Train Tracking:** Enter any 4- or 5-digit Indian Railways train number (e.g., `12951`, `12301`, `12615`, `12622`) to view real-time running status, delay badges, route completion percentage, next stop & distance, and a station-by-station timeline with platform numbers.
- **Interactive 3D/2D Map:** Powered by open-source **MapLibre GL JS** and **OpenFreeMap** tiles (no API key required). Displays completed vs. upcoming track segments, station labels, and a custom canvas train marker anchored at the exact reported live position that smoothly glides along the route on updates.
- **Trains Between Stations:** Search direct Indian Railways trains between any two stations with autocomplete, one-click station swap, train type filter (`RAJDHANI`, `SHATABDI`, `SUPERFAST`, `MAIL EXPRESS`, `EXPRESS`), running day filter (`Mon`–`Sun`), and sorting (Departure, Fastest, Train No.).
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
| Data Source | Public **eRail** endpoints (`erail.in`) | Live running status, train info, between-station schedules |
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
1. **Live Tab:** Type a 5-digit train number (or click a popular chip like `12951`) and click **Track**. Filter stops by `All`, `Passed`, or `Upcoming`, toggle **Auto 30s** refresh, or use the map buttons (**Refresh Live**, **Focus Train**, **3D View**, **Recenter**).
2. **Routes Tab:** Enter origin and destination station codes/names (e.g., `NDLS` → `HWH` or `MAS` → `SBC`), use the swap button if needed, filter by train type or running day, sort results, and click any train card to track it live.
3. **History Tab:** View recent searches and click any entry to re-run it, or click **Clear all**.
4. **Monitor Tab:** View real-time connected users, worker ticks, trending trains, and recent activity.

### Using the HTTP APIs in Your Own App

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check & worker stats |
| `GET` | `/api/live/:number` | Live running status (`?from=`, `?fresh=1`, `?silent=1`) |
| `GET` | `/api/train/:number` | Train details, timings, running days, category |
| `GET` | `/api/between?from=NDLS&to=HWH` | Direct trains between two station codes |
| `GET` | `/api/stations?q=chennai&limit=12` | Station autocomplete with lat/lng coordinates |
| `GET` | `/api/history?limit=25` | Recent in-memory search history |
| `DELETE` | `/api/history` | Clear search history |
| `GET` | `/api/stats` | Live users, worker ticks, trending trains |
| `GET` | `/api/stream` | Server-Sent Events stream for live telemetry |

#### Example `fetch` Call
```js
const res = await fetch("http://localhost:3000/api/live/12951");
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
│   ├── stations.js      # Major Indian Railways stations directory & coordinates
│   ├── history.js       # In-memory search history with deduplication
│   └── workers.js       # SSE live users hub & background worker loop
└── public/
    ├── index.html       # Sidebar shell & MapLibre GL container
    ├── style.css        # Light transit UI styles
    └── app.js           # Frontend logic, map layers, filters & SSE client
```

---

## Disclaimer

- This is an educational/trainee project and is **not affiliated with IRCTC, CRIS, or Indian Railways**.
- Live running data is sourced from public eRail pages and may occasionally be delayed or incomplete; always confirm time-sensitive travel details via official channels (139 / IRCTC).
